#!/usr/bin/env node

/**
 * Render Performance Comparison
 *
 * Compares the render timings of a change (head) with the timings of the
 * branch it starts from (base). Both sides are result files written by
 * `bun run perf:measure` with PERF_OUTPUT set, measured on the same machine.
 *
 * The number compared is the fastest measured round of each timing, over
 * every result file of a side. Other load on the machine only ever makes a
 * round slower, so the fastest round is the steadiest number from one run to
 * the next. `--stat median` compares the medians instead.
 *
 * A timing is a regression when head is slower than base by more than the
 * threshold ratio and by more than the floor in milliseconds. The floor keeps
 * timings of a millisecond or two from failing on noise. A scenario that only
 * one side has is listed and is not a failure. Without a base result the
 * script lists the head timings and passes.
 *
 * The table goes to the console. When GITHUB_STEP_SUMMARY is set, as it is in
 * GitHub Actions, the same table is appended to that file as Markdown.
 *
 * Usage: node scripts/perf-compare.js --head <file> [--head <file> ...]
 *        [--base <file> ...] [--threshold 1.5] [--floor 2] [--stat min]
 *   --head <file>      A result of the change. At least one.
 *   --base <file>      A result of the base branch.
 *   --threshold <n>    The head to base ratio above which a timing is a
 *                      regression. Default 1.5.
 *   --floor <ms>       The difference in milliseconds a regression must also
 *                      exceed. Default 2.
 *   --stat <name>      The number of a timing to compare: min, p25 or median.
 *                      Default min.
 * Exits 1 on a regression and 2 on a usage error.
 */

const fs = require('fs');

const PHASES = ['mount', 'update'];
const DEFAULT_THRESHOLD = 1.5;
const DEFAULT_FLOOR_MS = 2;
const STATS = {min: 'fastest round', p25: 'lower quartile', median: 'median'};
const DEFAULT_STAT = 'min';

function usageError(message) {
  console.error(`perf-compare: ${message}`);
  console.error(
    'Usage: node scripts/perf-compare.js --head <file> [--base <file>] [--threshold 1.5] [--floor 2] [--stat min]',
  );
  process.exit(2);
}

function readNumber(name, raw, least) {
  const value = Number(raw);

  if (raw === undefined || !Number.isFinite(value) || value < least) {
    usageError(`${name} must be a number of at least ${least}`);
  }

  return value;
}

function parseArguments(argv) {
  const options = {
    base: [],
    head: [],
    threshold: DEFAULT_THRESHOLD,
    floor: DEFAULT_FLOOR_MS,
    stat: DEFAULT_STAT,
  };

  for (let index = 0; index < argv.length; index += 2) {
    const name = argv[index];
    const value = argv[index + 1];

    if (name === '--base' || name === '--head') {
      if (value === undefined) {
        usageError(`${name} needs a file`);
      }

      options[name.slice(2)].push(value);
    } else if (name === '--threshold') {
      options.threshold = readNumber(name, value, 1);
    } else if (name === '--floor') {
      options.floor = readNumber(name, value, 0);
    } else if (name === '--stat') {
      if (!Object.hasOwn(STATS, value ?? '')) {
        usageError(`--stat must be one of ${Object.keys(STATS).join(', ')}`);
      }

      options.stat = value;
    } else {
      usageError(`unknown option ${name}`);
    }
  }

  if (options.head.length === 0) {
    usageError('--head needs at least one file');
  }

  return options;
}

function readResult(file) {
  let parsed;

  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    usageError(`cannot read ${file}: ${error.message}`);
  }

  if (!parsed || !Array.isArray(parsed.results)) {
    usageError(`${file} is not a result of perf:measure`);
  }

  return parsed.results;
}

/** The lowest value of every timing over the files of one side. */
function bestTimings(files, stat) {
  const best = new Map();

  for (const file of files) {
    for (const result of readResult(file)) {
      const timings = best.get(result.scenario) ?? {};

      for (const phase of PHASES) {
        const value = result[phase]?.[stat];

        if (typeof value !== 'number' || !Number.isFinite(value)) {
          usageError(`${file} has no ${phase} ${stat} for ${result.scenario}`);
        }

        timings[phase] =
          timings[phase] === undefined
            ? value
            : Math.min(timings[phase], value);
      }

      best.set(result.scenario, timings);
    }
  }

  return best;
}

function compare(base, head, {threshold, floor}) {
  const scenarios = [
    ...head.keys(),
    ...[...base.keys()].filter((scenario) => !head.has(scenario)),
  ];

  return scenarios.flatMap((scenario) =>
    PHASES.map((phase) => {
      const baseMs = base.get(scenario)?.[phase];
      const headMs = head.get(scenario)?.[phase];
      const row = {scenario, phase, baseMs, headMs, ratio: undefined};

      if (baseMs === undefined) {
        return {...row, status: 'only in head'};
      }

      if (headMs === undefined) {
        return {...row, status: 'only in base'};
      }

      // A base of 0 ms has no ratio. The floor decides alone.
      const slower =
        headMs - baseMs > floor &&
        (baseMs === 0 || headMs / baseMs > threshold);
      const faster =
        baseMs - headMs > floor &&
        (headMs === 0 || baseMs / headMs > threshold);

      return {
        ...row,
        ratio: baseMs === 0 ? undefined : headMs / baseMs,
        status: slower ? 'slower' : faster ? 'faster' : 'ok',
      };
    }),
  );
}

function milliseconds(value) {
  return value === undefined ? '-' : value.toFixed(2);
}

function tableCells(rows, withBase) {
  const header = withBase
    ? ['Scenario', 'Step', 'Base ms', 'Head ms', 'Ratio', 'Result']
    : ['Scenario', 'Step', 'Head ms'];
  const body = rows.map(({scenario, phase, baseMs, headMs, ratio, status}) =>
    withBase
      ? [
          scenario,
          phase,
          milliseconds(baseMs),
          milliseconds(headMs),
          ratio === undefined ? '-' : ratio.toFixed(2),
          status,
        ]
      : [scenario, phase, milliseconds(headMs)],
  );

  return [header, ...body];
}

// The scenario and the step are text. Every other column is a number or a
// short result, aligned to the right.
function isText(column) {
  return column < 2;
}

function consoleTable(cells) {
  const widths = cells[0].map((_, column) =>
    Math.max(...cells.map((row) => row[column].length)),
  );

  return cells
    .map((row) =>
      row
        .map((text, column) =>
          isText(column)
            ? text.padEnd(widths[column])
            : text.padStart(widths[column]),
        )
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
}

function markdownTable(cells) {
  const [header, ...body] = cells;
  const line = (row) => `| ${row.join(' | ')} |`;
  const rule = header.map((_, column) => (isText(column) ? '---' : '---:'));

  return [line(header), line(rule), ...body.map(line)].join('\n');
}

function main() {
  const options = parseArguments(process.argv.slice(2));
  const head = bestTimings(options.head, options.stat);
  const withBase = options.base.length > 0;
  const base = withBase ? bestTimings(options.base, options.stat) : new Map();
  const rows = compare(base, head, options);
  const cells = tableCells(rows, withBase);
  const regressions = rows.filter(({status}) => status === 'slower');

  const verdict = !withBase
    ? 'No base result. The timings are listed and nothing is compared.'
    : regressions.length === 0
      ? 'No render performance regression.'
      : `${regressions.length} render performance regression${
          regressions.length === 1 ? '' : 's'
        }: ${regressions
          .map(({scenario, phase}) => `${scenario} (${phase})`)
          .join(', ')}.`;
  const runs = (count) => `${count} run${count === 1 ? '' : 's'}`;
  const rule = withBase
    ? `Each number is the ${STATS[options.stat]} over ${runs(options.base.length)} of base and ${runs(options.head.length)} of head. A timing is slower when head is more than ${options.threshold} times base and more than ${options.floor} ms above it.`
    : `Each number is the ${STATS[options.stat]} over ${runs(options.head.length)}.`;

  console.log(`${consoleTable(cells)}\n\n${rule}\n${verdict}`);

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Render performance\n\n${markdownTable(cells)}\n\n${rule}\n\n${verdict}\n`,
    );
  }

  process.exit(regressions.length === 0 ? 0 : 1);
}

main();
