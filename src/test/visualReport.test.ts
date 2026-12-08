type Comparison = {differing: number; total: number};

type Verdict = {
  status: 'unchanged' | 'changed' | 'unstable' | 'failed';
  retried: boolean;
  reason?: string;
  percent?: number;
};

type Result = Verdict & {
  id: string;
  theme: string;
  baseSize?: {width: number; height: number};
  headSize?: {width: number; height: number};
  directory?: string;
};

type Counts = {
  compared: number;
  unchanged: number;
  retried: number;
  changed: number;
  unstable: number;
  failed: number;
  added: number;
  removed: number;
};

type Report = {
  counts: Counts;
  results: Result[];
  added: string[];
  removed: string[];
  allowChanges: boolean;
};

type Options = {
  allowChanges: boolean;
  base: string;
  head: string;
  out: string;
  story?: string;
  threshold: number;
  workers?: number;
};

// The parts of scripts/visual-regression.js that need no browser.
const {
  classify,
  classifyError,
  exitCode,
  formatPercent,
  pairStories,
  parseArguments,
  renderConsole,
  renderMarkdown,
  storyIds,
  summarize,
} = jest.requireActual<{
  classify: (shots: {
    first: Comparison;
    second?: Comparison;
    baseSelf?: Comparison;
    headSelf?: Comparison;
    threshold: number;
  }) => Verdict;
  classifyError: (errors: {baseError?: string; headError?: string}) => Verdict;
  exitCode: (counts: Counts, allowChanges: boolean) => number;
  formatPercent: (percent: number) => string;
  pairStories: (
    baseIds: string[],
    headIds: string[],
    only?: string,
  ) => {shared: string[]; added: string[]; removed: string[]};
  parseArguments: (argv: string[]) => Options;
  renderConsole: (report: Report) => string;
  renderMarkdown: (report: Report) => string;
  storyIds: (index: {
    entries?: Record<string, {id: string; type: string}>;
  }) => string[];
  summarize: (run: {
    results: Result[];
    added: string[];
    removed: string[];
  }) => Counts;
}>('../../scripts/visual-report');

const SAME: Comparison = {differing: 0, total: 0};
const DIFFERENT: Comparison = {differing: 500, total: 10_000};
const REQUIRED = ['--base', 'a', '--head', 'b', '--out', 'c'];

describe('parseArguments', () => {
  it('reads the directories and leaves the rest at its default', () => {
    expect(parseArguments(REQUIRED)).toEqual({
      allowChanges: false,
      base: 'a',
      head: 'b',
      out: 'c',
      story: undefined,
      threshold: 0,
      workers: undefined,
    });
  });

  it('reads the optional arguments', () => {
    expect(
      parseArguments([
        ...REQUIRED,
        '--story',
        'button--',
        '--threshold',
        '0.5',
        '--workers',
        '2',
        '--allow-changes',
      ]),
    ).toMatchObject({
      allowChanges: true,
      story: 'button--',
      threshold: 0.5,
      workers: 2,
    });
  });

  it.each([
    [['--base', 'a', '--head', 'b'], '--out is required'],
    [[...REQUIRED, '--story'], '--story needs a value'],
    [[...REQUIRED, '--story', '--allow-changes'], '--story needs a value'],
    [[...REQUIRED, '--update'], 'Unknown argument "--update"'],
    [[...REQUIRED, '--threshold', 'some'], '--threshold is a percentage'],
    [[...REQUIRED, '--threshold', '101'], '--threshold is a percentage'],
    [[...REQUIRED, '--workers', '0'], '--workers is a whole number'],
  ])('rejects %j', (argv, message) => {
    expect(() => parseArguments(argv)).toThrow(message);
  });
});

describe('pairStories', () => {
  const index = (ids: string[]) => ({
    entries: Object.fromEntries([
      ...ids.map((id) => [id, {id, type: 'story'}]),
      ['button--docs', {id: 'button--docs', type: 'docs'}],
    ]),
  });

  it('lists only the stories of a build, in order', () => {
    expect(storyIds(index(['chip--usage', 'button--usage']))).toEqual([
      'button--usage',
      'chip--usage',
    ]);
    expect(storyIds({})).toEqual([]);
  });

  it('splits two builds into shared, new and removed stories', () => {
    expect(
      pairStories(
        ['button--usage', 'chip--usage', 'hr--usage'],
        ['button--sizes', 'button--usage', 'chip--usage'],
      ),
    ).toEqual({
      added: ['button--sizes'],
      removed: ['hr--usage'],
      shared: ['button--usage', 'chip--usage'],
    });
  });

  it('keeps only the ids that contain the filter', () => {
    expect(
      pairStories(
        ['button--usage', 'chip--usage', 'hr--usage'],
        ['button--sizes', 'button--usage', 'chip--usage'],
        'button',
      ),
    ).toEqual({
      added: ['button--sizes'],
      removed: [],
      shared: ['button--usage'],
    });
  });
});

describe('classify', () => {
  it('calls equal first shots unchanged without a second pair', () => {
    expect(classify({first: SAME, threshold: 0})).toEqual({
      status: 'unchanged',
      retried: false,
    });
  });

  it('forgives a difference that the second pair does not repeat', () => {
    expect(
      classify({
        first: DIFFERENT,
        second: SAME,
        baseSelf: DIFFERENT,
        headSelf: SAME,
        threshold: 0,
      }),
    ).toEqual({status: 'unchanged', retried: true});
  });

  it('reports a difference that both pairs show and both builds repeat', () => {
    expect(
      classify({
        first: DIFFERENT,
        second: DIFFERENT,
        baseSelf: SAME,
        headSelf: SAME,
        threshold: 0,
      }),
    ).toEqual({
      status: 'changed',
      retried: true,
      differing: 500,
      total: 10_000,
      percent: 5,
    });
  });

  it.each([
    ['base', DIFFERENT, SAME],
    ['head', SAME, DIFFERENT],
  ])(
    'skips a story whose %s build differs from itself',
    (build, baseSelf, headSelf) => {
      expect(
        classify({
          first: DIFFERENT,
          second: DIFFERENT,
          baseSelf,
          headSelf,
          threshold: 0,
        }),
      ).toEqual({
        status: 'unstable',
        retried: true,
        reason: `two shots of the ${build} build differ`,
      });
    },
  );

  it('ignores a difference up to the threshold', () => {
    expect(classify({first: DIFFERENT, threshold: 5}).status).toBe('unchanged');
    expect(
      classify({
        first: DIFFERENT,
        second: DIFFERENT,
        baseSelf: SAME,
        headSelf: SAME,
        threshold: 4.9,
      }).status,
    ).toBe('changed');
  });
});

describe('classifyError', () => {
  it('fails a story that only the head build cannot render', () => {
    expect(
      classifyError({headError: 'Timeout 30000ms exceeded.\nCall log:'}),
    ).toEqual({
      status: 'failed',
      retried: false,
      reason: 'the head build did not render: Timeout 30000ms exceeded.',
    });
  });

  it('skips a story that the base build cannot render', () => {
    expect(
      classifyError({baseError: 'Timeout', headError: 'Timeout'}),
    ).toMatchObject({
      status: 'unstable',
      reason: 'the base build did not render: Timeout',
    });
  });
});

describe('the report', () => {
  const results: Result[] = [
    {id: 'button--usage', theme: 'light', status: 'unchanged', retried: false},
    {id: 'button--usage', theme: 'dark', status: 'unchanged', retried: true},
    {
      id: 'chip--usage',
      theme: 'light',
      status: 'changed',
      retried: true,
      percent: 0.004,
      baseSize: {width: 1024, height: 768},
      headSize: {width: 1024, height: 768},
      directory: 'chip--usage/light',
    },
    {
      id: 'chip--usage',
      theme: 'dark',
      status: 'changed',
      retried: true,
      percent: 12.345,
      baseSize: {width: 1024, height: 768},
      headSize: {width: 1024, height: 900},
      directory: 'chip--usage/dark',
    },
    {
      id: 'skeleton--usage',
      theme: 'light',
      status: 'unstable',
      retried: true,
      reason: 'two shots of the base build differ',
    },
  ];
  const added = ['button--sizes'];
  const removed = ['hr--usage'];
  const counts = summarize({results, added, removed});
  const report = {counts, results, added, removed, allowChanges: false};
  const clean = {
    counts: summarize({results: results.slice(0, 2), added: [], removed: []}),
    results: results.slice(0, 2),
    added: [],
    removed: [],
    allowChanges: false,
  };
  const broken: Result = {
    id: 'hr--usage',
    theme: 'dark',
    status: 'failed',
    retried: false,
    reason: 'the head build did not render: Timeout',
  };

  it('counts each outcome', () => {
    expect(counts).toEqual({
      compared: 5,
      unchanged: 2,
      retried: 1,
      changed: 2,
      unstable: 1,
      failed: 0,
      added: 1,
      removed: 1,
    });
  });

  it('fails on a change unless changes are allowed', () => {
    expect(exitCode(counts, false)).toBe(1);
    expect(exitCode(counts, true)).toBe(0);
    expect(exitCode(clean.counts, false)).toBe(0);
  });

  it('fails on a story that stopped rendering even when changes are allowed', () => {
    const withBroken = summarize({results: [broken], added: [], removed: []});

    expect(exitCode(withBroken, true)).toBe(1);
  });

  it('prints a percentage that never rounds a change down to zero', () => {
    expect(formatPercent(0)).toBe('0.00%');
    expect(formatPercent(0.004)).toBe('<0.01%');
    expect(formatPercent(12.345)).toBe('12.35%');
  });

  it('prints the counts and each list to the console', () => {
    expect(renderConsole(report)).toBe(
      [
        'Stories in 2 themes: 5 compared, 2 changed, 1 unstable, 0 failed, 1 new, 1 removed.',
        '1 differed once and matched on the second shot.',
        '',
        'Changed:',
        '  chip--usage (light) <0.01%',
        '  chip--usage (dark) 12.35%, 1024x768 to 1024x900',
        '',
        'Unstable, skipped:',
        '  skeleton--usage (light): two shots of the base build differ',
        '',
        'New:',
        '  button--sizes',
        '',
        'Removed:',
        '  hr--usage',
        '',
        '✗ Visual changes found.',
      ].join('\n'),
    );
  });

  it('ends the console summary with the outcome', () => {
    expect(renderConsole(clean)).toMatch(/✓ No visual changes\.$/);
    expect(renderConsole({...report, allowChanges: true})).toMatch(
      /✓ Visual changes found and allowed\.$/,
    );
    expect(
      renderConsole({
        ...clean,
        counts: summarize({results: [broken], added: [], removed: []}),
        results: [broken],
      }),
    ).toMatch(
      /Failed:\n {2}hr--usage \(dark\): the head build did not render: Timeout\n\n✗ A story no longer renders\.$/,
    );
  });

  it('writes the Markdown summary with a table of the changed stories', () => {
    const markdown = renderMarkdown(report);

    expect(markdown).toContain(
      'Visual changes found. If they are intended, add the `🎨 design` label to the pull request.',
    );
    expect(markdown).toContain('| 5 | 2 | 1 | 0 | 1 | 1 |');
    expect(markdown).toContain(
      '| `chip--usage` | dark | 12.35% | 1024x768 to 1024x900 | `chip--usage/dark` |',
    );
    expect(markdown).toContain(
      '| `skeleton--usage` | light | two shots of the base build differ |',
    );
    expect(markdown).toContain('### New\n\n- `button--sizes`');
    expect(markdown).toContain('### Removed\n\n- `hr--usage`');
  });

  it('keeps the Markdown summary short when nothing changed', () => {
    const markdown = renderMarkdown(clean);

    expect(markdown).toContain('No visual changes.');
    expect(markdown).not.toContain('###');
    expect(renderMarkdown({...report, allowChanges: true})).toContain(
      'Visual changes found and allowed.',
    );
  });

  it('says in the Markdown summary that a story no longer renders', () => {
    const markdown = renderMarkdown({
      ...clean,
      counts: summarize({results: [broken], added: [], removed: []}),
      results: [broken],
    });

    expect(markdown).toContain('A story no longer renders.');
    expect(markdown).toContain(
      '### Failed\n\n| Story | Theme | Reason |\n| --- | --- | --- |\n| `hr--usage` | dark | the head build did not render: Timeout |',
    );
  });
});
