/**
 * Render performance measurement
 *
 * Mounts and updates every scenario of perf/scenarios.tsx in the Jest
 * environment of the tests, with real timers, and times both steps with
 * `performance.now()`. A round runs every scenario once. The first rounds
 * warm up and are not counted. Every timing is reported as the median of the
 * measured rounds, with the quartiles and the extremes as the spread. The
 * fastest round is the number that other load on the machine changes least,
 * and the one scripts/perf-compare.js compares.
 *
 * The test renderer runs React and the JavaScript of the components. It does
 * not lay out or draw anything, so the numbers say nothing about native work.
 *
 * jest.config.ts matches files under src/ only, so `bun run test` and the
 * coverage run never load this file. `bun run perf:measure` runs it in the
 * `native` project with another `testMatch`.
 *
 * Usage: bun run perf:measure
 *   PERF_OUTPUT=<file>   Also write the result as JSON, for
 *                        scripts/perf-compare.js.
 *   PERF_WARMUP=<count>  Warm-up rounds. Default 10.
 *   PERF_RUNS=<count>    Measured rounds. Default 40.
 *   PERF_SCENARIO=<text> Run only the scenarios whose name contains the text.
 */

import {mkdirSync, writeFileSync} from 'fs';
import {dirname, resolve} from 'path';
// The clock of Node. React Native's Jest setup replaces the global
// `performance.now` with `Date.now`, which counts whole milliseconds.
import {performance} from 'perf_hooks';
import {useEffect, type ReactElement} from 'react';
import {act, render} from '@testing-library/react-native';

import {useTheme} from '../src/providers/ThemeProvider';
import {createComponent} from '../test/testUtils';
import {scenarios, type Scenario} from './scenarios';

type Timing = {
  median: number;
  p25: number;
  p75: number;
  min: number;
  max: number;
};

type ScenarioResult = {
  scenario: string;
  mount: Timing;
  update: Timing;
};

type ThemeHandle = {toggle: () => void};

const WARMUP_RUNS = readCount('PERF_WARMUP', 10, 0);
const MEASURED_RUNS = readCount('PERF_RUNS', 40, 1);
const OUTPUT = process.env.PERF_OUTPUT;
const FILTER = process.env.PERF_SCENARIO;

function readCount(name: string, fallback: number, least: number): number {
  const raw = process.env[name];

  if (raw === undefined || raw === '') {
    return fallback;
  }

  const count = Number(raw);

  if (!Number.isInteger(count) || count < least) {
    throw new Error(
      `${name} must be a whole number of at least ${least}, got "${raw}"`,
    );
  }

  return count;
}

/** Gives the measurement a way to change the theme from outside the tree. */
function ThemeControl({handle}: {handle: ThemeHandle}): null {
  const {changeThemeType} = useTheme();

  useEffect(() => {
    handle.toggle = () => changeThemeType();
  }, [changeThemeType, handle]);

  return null;
}

function runOnce(scenario: Scenario): {mount: number; update: number} {
  const handle: ThemeHandle = {toggle: () => {}};
  const wrap = (element: ReactElement): ReactElement =>
    createComponent(
      <>
        <ThemeControl handle={handle} />
        {element}
      </>,
    );

  const mountStart = performance.now();
  const view = render(wrap(scenario.mount()));
  const mount = performance.now() - mountStart;

  const updateStart = performance.now();

  scenario.update({
    rerender: (element) => view.rerender(wrap(element)),
    toggleTheme: () => {
      void act(() => handle.toggle());
    },
  });

  const update = performance.now() - updateStart;

  view.unmount();
  // The mocks of the test setup record the arguments of every call, which
  // keeps the trees of all rounds in memory until the heap is full.
  jest.clearAllMocks();

  return {mount, update};
}

function quantile(sorted: number[], fraction: number): number {
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);

  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function summarize(samples: number[]): Timing {
  const sorted = [...samples].sort((a, b) => a - b);
  const round = (value: number): number => Math.round(value * 1000) / 1000;

  return {
    median: round(quantile(sorted, 0.5)),
    p25: round(quantile(sorted, 0.25)),
    p75: round(quantile(sorted, 0.75)),
    min: round(sorted[0]),
    max: round(sorted[sorted.length - 1]),
  };
}

/**
 * Lets the event loop turn, as it does between two renders of an
 * application. Timers the last tree started run here, outside the timings,
 * and the garbage collector can free what the tree held.
 */
function eventLoopTurn(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}

/**
 * Runs the scenarios in turn, one repetition of each per round, instead of
 * every repetition of one scenario in a row. Whatever else the machine does
 * for a few seconds then slows a few rounds of every scenario, and not most
 * rounds of one scenario.
 */
async function measure(selected: Scenario[]): Promise<ScenarioResult[]> {
  for (let round = 0; round < WARMUP_RUNS; round += 1) {
    for (const scenario of selected) {
      runOnce(scenario);
      await eventLoopTurn();
    }
  }

  const samples: {mounts: number[]; updates: number[]}[] = selected.map(() => ({
    mounts: [],
    updates: [],
  }));

  for (let round = 0; round < MEASURED_RUNS; round += 1) {
    for (const [index, scenario] of selected.entries()) {
      const {mount, update} = runOnce(scenario);

      samples[index].mounts.push(mount);
      samples[index].updates.push(update);
      await eventLoopTurn();
    }
  }

  return selected.map((scenario, index) => ({
    scenario: scenario.name,
    mount: summarize(samples[index].mounts),
    update: summarize(samples[index].updates),
  }));
}

function formatTable(results: ScenarioResult[]): string {
  const rows = [
    ['Scenario', 'Step', 'Fastest ms', 'P25 ms', 'Median ms', 'P75 ms'],
    ...results.flatMap(({scenario, mount, update}) =>
      (
        [
          ['mount', mount],
          ['update', update],
        ] as const
      ).map(([step, {min, p25, median, p75}]) => [
        scenario,
        step,
        ...[min, p25, median, p75].map((value) => value.toFixed(2)),
      ]),
    ),
  ];
  const widths = rows[0].map((_, column) =>
    Math.max(...rows.map((row) => row[column].length)),
  );

  return rows
    .map((row) =>
      row
        .map((text, column) =>
          column < 2
            ? text.padEnd(widths[column])
            : text.padStart(widths[column]),
        )
        .join('  '),
    )
    .join('\n');
}

// One test runs every repetition of every scenario.
jest.setTimeout(600_000);

describe('render performance', () => {
  const selected = scenarios.filter(
    ({name}) => !FILTER || name.includes(FILTER),
  );

  beforeAll(() => {
    // test/testSetupEnv.ts installs fake timers. Timers a component starts
    // must run as they do in an application.
    jest.useRealTimers();
  });

  it('has scenarios with unique names', () => {
    const names = scenarios.map(({name}) => name);

    expect(selected.length).toBeGreaterThan(0);
    expect(new Set(names).size).toBe(names.length);
  });

  it('measures the mount and the update of every scenario', async () => {
    const results = await measure(selected);

    for (const {mount, update} of results) {
      expect(Number.isFinite(mount.median)).toBe(true);
      expect(Number.isFinite(update.median)).toBe(true);
    }

    process.stdout.write(
      `\n${WARMUP_RUNS} warm-up and ${MEASURED_RUNS} measured rounds\n\n${formatTable(results)}\n\n`,
    );

    if (OUTPUT) {
      const file = resolve(OUTPUT);

      mkdirSync(dirname(file), {recursive: true});
      writeFileSync(
        file,
        `${JSON.stringify(
          {
            version: 1,
            createdAt: new Date().toISOString(),
            node: process.version,
            platform: `${process.platform} ${process.arch}`,
            warmupRuns: WARMUP_RUNS,
            measuredRuns: MEASURED_RUNS,
            results,
          },
          null,
          2,
        )}\n`,
      );
      process.stdout.write(`Result written to ${file}\n\n`);
    }
  });
});
