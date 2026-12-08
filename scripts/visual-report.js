/**
 * Visual regression report
 *
 * The parts of scripts/visual-regression.js that need no browser: reading the
 * arguments, pairing the stories of two builds, deciding what a pair of
 * screenshots means, and writing the report. Jest covers this file.
 */

const THEMES = ['light', 'dark'];

const VALUE_OPTIONS = {
  '--base': 'base',
  '--head': 'head',
  '--out': 'out',
  '--story': 'story',
  '--threshold': 'threshold',
  '--workers': 'workers',
};

const USAGE =
  'Usage: node scripts/visual-regression.js --base <dir> --head <dir> --out <dir>\n' +
  '       [--story <id-substring>] [--threshold <percent>] [--workers <count>]\n' +
  '       [--allow-changes]';

function parseArguments(argv) {
  const options = {
    allowChanges: false,
    base: undefined,
    head: undefined,
    out: undefined,
    story: undefined,
    // The share of pixels, in percent, that may differ in an unchanged story.
    threshold: 0,
    workers: undefined,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const name = argv[index];

    if (name === '--allow-changes') {
      options.allowChanges = true;
      continue;
    }

    const key = VALUE_OPTIONS[name];

    if (!key) {
      throw new Error(`Unknown argument "${name}".\n${USAGE}`);
    }

    const value = argv[index + 1];

    if (value === undefined || value.startsWith('--')) {
      throw new Error(`${name} needs a value.\n${USAGE}`);
    }

    options[key] = value;
    index += 1;
  }

  for (const name of ['base', 'head', 'out']) {
    if (!options[name]) {
      throw new Error(`--${name} is required.\n${USAGE}`);
    }
  }

  options.threshold = Number(options.threshold);

  if (
    !Number.isFinite(options.threshold) ||
    options.threshold < 0 ||
    options.threshold > 100
  ) {
    throw new Error('--threshold is a percentage between 0 and 100.');
  }

  if (options.workers !== undefined) {
    options.workers = Number(options.workers);

    if (!Number.isInteger(options.workers) || options.workers < 1) {
      throw new Error('--workers is a whole number, 1 or more.');
    }
  }

  return options;
}

/** The story ids of a built Storybook, from its index.json. */
function storyIds(index) {
  return Object.values(index.entries ?? {})
    .filter((entry) => entry.type === 'story')
    .map((entry) => entry.id)
    .sort();
}

/** Splits the stories of two builds into shared, new and removed ones. */
function pairStories(baseIds, headIds, only) {
  const matches = (id) => !only || id.includes(only);
  const inBase = new Set(baseIds);
  const inHead = new Set(headIds);

  return {
    added: headIds.filter((id) => !inBase.has(id) && matches(id)),
    removed: baseIds.filter((id) => !inHead.has(id) && matches(id)),
    shared: headIds.filter((id) => inBase.has(id) && matches(id)),
  };
}

function percentOf(comparison) {
  return comparison.total === 0
    ? 0
    : (comparison.differing / comparison.total) * 100;
}

function differs(comparison, threshold) {
  return comparison.differing > 0 && percentOf(comparison) > threshold;
}

/**
 * Decides what the screenshots of one story in one theme mean.
 *
 * `first` compares the first base shot with the first head shot. When they
 * differ, both builds are shot again: `second` compares that second pair,
 * `baseSelf` the two base shots and `headSelf` the two head shots. Each is
 * `{differing, total}` in pixels.
 */
function classify({first, second, baseSelf, headSelf, threshold}) {
  if (!differs(first, threshold)) {
    return {status: 'unchanged', retried: false};
  }

  if (!differs(second, threshold)) {
    // A one-off difference: the second pair of shots agrees.
    return {status: 'unchanged', retried: true};
  }

  if (differs(baseSelf, threshold) || differs(headSelf, threshold)) {
    return {
      status: 'unstable',
      retried: true,
      reason: differs(baseSelf, threshold)
        ? 'two shots of the base build differ'
        : 'two shots of the head build differ',
    };
  }

  return {
    status: 'changed',
    retried: true,
    differing: second.differing,
    total: second.total,
    percent: percentOf(second),
  };
}

/** A story that could not be shot. Only a head that stops rendering fails. */
function classifyError({baseError, headError}) {
  if (baseError) {
    return {
      status: 'unstable',
      retried: false,
      reason: `the base build did not render: ${firstLine(baseError)}`,
    };
  }

  return {
    status: 'failed',
    retried: false,
    reason: `the head build did not render: ${firstLine(headError)}`,
  };
}

function firstLine(text) {
  return String(text).split('\n')[0].trim();
}

function summarize({results, added, removed}) {
  const withStatus = (status) =>
    results.filter((result) => result.status === status);

  return {
    compared: results.length,
    unchanged: withStatus('unchanged').length,
    retried: results.filter(
      (result) => result.status === 'unchanged' && result.retried,
    ).length,
    changed: withStatus('changed').length,
    unstable: withStatus('unstable').length,
    failed: withStatus('failed').length,
    added: added.length,
    removed: removed.length,
  };
}

function exitCode(counts, allowChanges) {
  if (counts.failed > 0) return 1;

  return counts.changed > 0 && !allowChanges ? 1 : 0;
}

function formatPercent(percent) {
  if (percent > 0 && percent < 0.01) return '<0.01%';

  return `${percent.toFixed(2)}%`;
}

function formatSize(size) {
  return `${size.width}x${size.height}`;
}

function changeNote(result) {
  const sizeChanged =
    result.baseSize.width !== result.headSize.width ||
    result.baseSize.height !== result.headSize.height;

  return sizeChanged
    ? `${formatSize(result.baseSize)} to ${formatSize(result.headSize)}`
    : '';
}

function countsLine(counts) {
  return [
    `${counts.compared} compared`,
    `${counts.changed} changed`,
    `${counts.unstable} unstable`,
    `${counts.failed} failed`,
    `${counts.added} new`,
    `${counts.removed} removed`,
  ].join(', ');
}

function renderConsole({counts, results, added, removed, allowChanges}) {
  const lines = [
    `Stories in ${THEMES.length} themes: ${countsLine(counts)}.`,
    `${counts.retried} differed once and matched on the second shot.`,
  ];
  const list = (title, rows) => {
    if (rows.length === 0) return;

    lines.push('', title, ...rows.map((row) => `  ${row}`));
  };

  list(
    'Changed:',
    results
      .filter((result) => result.status === 'changed')
      .map((result) => {
        const note = changeNote(result);

        return `${result.id} (${result.theme}) ${formatPercent(result.percent)}${note ? `, ${note}` : ''}`;
      }),
  );
  list(
    'Failed:',
    results
      .filter((result) => result.status === 'failed')
      .map((result) => `${result.id} (${result.theme}): ${result.reason}`),
  );
  list(
    'Unstable, skipped:',
    results
      .filter((result) => result.status === 'unstable')
      .map((result) => `${result.id} (${result.theme}): ${result.reason}`),
  );
  list('New:', added);
  list('Removed:', removed);

  lines.push('');

  if (counts.failed > 0) {
    lines.push('✗ A story no longer renders.');
  } else if (counts.changed > 0) {
    lines.push(
      allowChanges
        ? '✓ Visual changes found and allowed.'
        : '✗ Visual changes found.',
    );
  } else {
    lines.push('✓ No visual changes.');
  }

  return lines.join('\n');
}

function escapeCell(text) {
  return String(text).replace(/\|/g, '\\|');
}

function renderMarkdown({counts, results, added, removed, allowChanges}) {
  const lines = ['## Visual regression', ''];
  const changed = results.filter((result) => result.status === 'changed');
  const failed = results.filter((result) => result.status === 'failed');
  const unstable = results.filter((result) => result.status === 'unstable');

  if (counts.failed > 0) {
    lines.push('A story no longer renders.');
  } else if (counts.changed > 0) {
    lines.push(
      allowChanges
        ? 'Visual changes found and allowed.'
        : 'Visual changes found. If they are intended, add the `🎨 design` label to the pull request.',
    );
  } else {
    lines.push('No visual changes.');
  }

  lines.push(
    '',
    '| Compared | Changed | Unstable | Failed | New | Removed |',
    '| ---: | ---: | ---: | ---: | ---: | ---: |',
    `| ${counts.compared} | ${counts.changed} | ${counts.unstable} | ${counts.failed} | ${counts.added} | ${counts.removed} |`,
    '',
    `Each story is compared in ${THEMES.join(' and ')}. ${counts.retried} differed once and matched on the second shot.`,
  );

  if (changed.length > 0) {
    lines.push(
      '',
      '### Changed',
      '',
      '| Story | Theme | Pixels changed | Size | Images |',
      '| --- | --- | ---: | --- | --- |',
      ...changed.map(
        (result) =>
          `| \`${escapeCell(result.id)}\` | ${result.theme} | ${formatPercent(result.percent)} | ${changeNote(result)} | \`${escapeCell(result.directory)}\` |`,
      ),
      '',
      'The report directory holds `base.png`, `head.png` and `diff.png` for each row. On a pull request it is the `visual-report` artifact of the run.',
    );
  }

  const reasons = (title, rows) => {
    if (rows.length === 0) return;

    lines.push(
      '',
      `### ${title}`,
      '',
      '| Story | Theme | Reason |',
      '| --- | --- | --- |',
      ...rows.map(
        (result) =>
          `| \`${escapeCell(result.id)}\` | ${result.theme} | ${escapeCell(result.reason)} |`,
      ),
    );
  };

  reasons('Failed', failed);
  reasons('Unstable, skipped', unstable);

  const ids = (title, rows) => {
    if (rows.length === 0) return;

    lines.push('', `### ${title}`, '', ...rows.map((id) => `- \`${id}\``));
  };

  ids('New', added);
  ids('Removed', removed);

  return `${lines.join('\n')}\n`;
}

module.exports = {
  THEMES,
  classify,
  classifyError,
  differs,
  exitCode,
  formatPercent,
  pairStories,
  parseArguments,
  renderConsole,
  renderMarkdown,
  storyIds,
  summarize,
};
