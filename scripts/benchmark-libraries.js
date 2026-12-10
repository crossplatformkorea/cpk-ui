#!/usr/bin/env node

/**
 * Library Benchmark
 *
 * Builds examples/benchmark once for each implementation of its three screens
 * (cpk-ui, other React Native component libraries and a baseline written with
 * React Native's own components), outside this repository, from the packed
 * npm tarball of cpk-ui. Every build is a production web export of the same
 * app with the same React, React Native and react-native-web.
 *
 * It measures the JavaScript each library adds over the baseline, raw and
 * gzip, then drives every build in headless Chromium with the CPU slowed
 * down, and times how long each screen takes to mount, how long 20 re-renders
 * of a parent of 500 unchanged buttons take, and how long a switch from the
 * light to the dark theme takes. Each number is the median over several fresh
 * page loads, printed with the spread.
 *
 * It prints one table per metric and writes benchmark.md and benchmark.json,
 * with every sample and the versions of everything involved, to the output
 * folder. See docs/BENCHMARK.md for the method and how to read the numbers.
 *
 * Usage: node scripts/benchmark-libraries.js [options]
 *   --only <names>  Comma-separated implementations to run, for example
 *                   `cpk-ui,paper`. The baseline is always built.
 *   --runs <n>      Fresh page loads for each screen of each implementation.
 *                   Default 10.
 *   --out <dir>     Where the reports go. Default benchmark-results.
 *   --keep          Keep the temporary app folder.
 *   --dir <path>    Measure the builds a run with --keep left in that folder
 *                   instead of building again.
 * Requires: bun run build, and `bunx playwright install chromium` once.
 */

// The functions Playwright runs in the page use these browser globals.
/* global document, getComputedStyle, setTimeout, window */

const {execFileSync} = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const LIB = path.join(ROOT, 'lib');
const FIXTURE = path.join(ROOT, 'examples', 'benchmark');
const KEEP = process.argv.includes('--keep');
const REUSED = readOption('--dir') && path.resolve(readOption('--dir'));
const RUNS = Number(readOption('--runs') || 10);
const OUT = path.resolve(readOption('--out') || 'benchmark-results');
const TIMEOUT_MS = 600_000;

/** How many times slower than this machine the page's CPU runs. */
const CPU_THROTTLE = 4;
/** Measurements of each operation after the first, within one page load. */
const REPEATS = 5;
/** Re-renders of the parent in one update measurement. */
const RERENDERS = 20;
const VIEWPORT = {width: 412, height: 915};
const BASELINE = 'plain';

const CPK_UI_PACKAGES = ['cpk-ui', 'kstyled', 'babel-plugin-kstyled'];

/**
 * The implementations, by the name of their file in examples/benchmark/src/impls.
 * `packages` are the ones whose versions go in benchmark.json. The tables
 * print the version of the first.
 */
const IMPLEMENTATIONS = {
  plain: {label: 'React Native only (baseline)', packages: []},
  'cpk-ui': {label: 'cpk-ui, subpath imports', packages: CPK_UI_PACKAGES},
  'cpk-ui-root': {label: 'cpk-ui, root import', packages: CPK_UI_PACKAGES},
  paper: {label: 'react-native-paper', packages: ['react-native-paper']},
  rneui: {
    label: '@rneui/themed',
    packages: [
      '@rneui/themed',
      '@rneui/base',
      '@react-native-vector-icons/fontawesome',
    ],
  },
  tamagui: {
    label: 'tamagui',
    packages: ['tamagui', '@tamagui/config', '@tamagui/metro-plugin'],
  },
  gluestack: {
    label: '@gluestack-ui/themed',
    packages: [
      '@gluestack-ui/themed',
      '@gluestack-ui/config',
      '@gluestack-style/react',
    ],
  },
};

const SHARED_PACKAGES = [
  'expo',
  'react',
  'react-dom',
  'react-native',
  'react-native-web',
];

const SCREENS = ['list', 'form', 'update'];

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
};

function readOption(name) {
  const index = process.argv.indexOf(name);

  return index === -1 ? undefined : process.argv[index + 1];
}

function selectedImplementations() {
  const only = readOption('--only');
  const names = only
    ? only.split(',').map((name) => name.trim())
    : Object.keys(IMPLEMENTATIONS);
  const unknown = names.filter((name) => !IMPLEMENTATIONS[name]);

  if (unknown.length > 0) {
    throw new Error(
      `Unknown implementation: ${unknown.join(', ')}. Known: ${Object.keys(IMPLEMENTATIONS).join(', ')}`,
    );
  }

  // The baseline first: every bundle size is a difference from it. A name
  // given twice is built and measured once.
  return [...new Set([BASELINE, ...names])];
}

function pass(label, started) {
  console.log(
    `\x1b[32m✓\x1b[0m  ${label} \x1b[90m(${Date.now() - started}ms)\x1b[0m`,
  );
}

function run(command, args, cwd, env = {}) {
  const started = Date.now();
  const variables = Object.entries(env)
    .map(([name, value]) => `${name}=${value} `)
    .join('');

  try {
    execFileSync(command, args, {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: TIMEOUT_MS,
      env: {...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', ...env},
    });
  } catch (error) {
    const output = [error.stdout, error.stderr].filter(Boolean).join('\n');

    throw new Error(
      `${variables}${command} ${args.join(' ')} failed:\n${output || error.message}`,
    );
  }

  pass(`${variables}${command} ${args.join(' ')}`, started);
}

/**
 * Rewrites every `cpk-ui/<subpath>` import of a source file into one import
 * from the package root, so both cpk-ui builds are of the same screens.
 */
function withRootImports(source) {
  const subpathImport = /^import \{([^}]+)\} from 'cpk-ui\/[^']+';\n/gm;
  const names = [...source.matchAll(subpathImport)].flatMap((match) =>
    match[1].split(',').map((name) => name.trim()),
  );

  if (names.length === 0) {
    throw new Error('cpk-ui.tsx has no cpk-ui subpath imports to rewrite');
  }

  let placed = false;

  return source
    .replace(subpathImport, () => {
      if (placed) return '';
      placed = true;

      return `import {${names.sort().join(', ')}} from 'cpk-ui';\n`;
    })
    .replace("name: 'cpk-ui'", "name: 'cpk-ui-root'");
}

function listFiles(directory) {
  return fs
    .readdirSync(directory, {withFileTypes: true})
    .flatMap((entry) =>
      entry.isDirectory()
        ? listFiles(path.join(directory, entry.name))
        : [path.join(directory, entry.name)],
    );
}

/** The size of all the JavaScript of an export, as it is and gzipped. */
function bundleSize(directory) {
  const files = listFiles(directory).filter((file) => file.endsWith('.js'));

  return {
    raw: files.reduce((sum, file) => sum + fs.statSync(file).size, 0),
    gzip: files.reduce(
      (sum, file) =>
        sum + zlib.gzipSync(fs.readFileSync(file), {level: 9}).length,
      0,
    ),
  };
}

function serve(directory) {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(request.url.split('?')[0]);
    const filePath = path.join(
      directory,
      pathname === '/' ? 'index.html' : pathname,
    );

    if (!filePath.startsWith(directory) || !fs.existsSync(filePath)) {
      response.writeHead(404).end();

      return;
    }

    response.writeHead(200, {
      'Content-Type':
        MIME_TYPES[path.extname(filePath)] || 'application/octet-stream',
    });
    fs.createReadStream(filePath).pipe(response);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function installedVersion(app, name) {
  return JSON.parse(
    fs.readFileSync(
      path.join(app, 'node_modules', name, 'package.json'),
      'utf8',
    ),
  ).version;
}

/**
 * The Metro that Expo bundles with. Another package may bring a second copy
 * to the top of node_modules, so this resolves it the way Expo does.
 */
function bundlerVersion(app) {
  const modules = path.join(app, 'node_modules');
  const expoMetro = path.join(modules, '@expo', 'metro');
  const manifest = require.resolve('metro/package.json', {
    paths: [fs.existsSync(expoMetro) ? expoMetro : modules],
  });

  return JSON.parse(fs.readFileSync(manifest, 'utf8')).version;
}

/** Packs cpk-ui, installs the app and exports one build per implementation. */
function build(workspace, names) {
  const app = path.join(workspace, 'app');

  run('npm', ['pack', '--pack-destination', workspace], LIB);

  const tarball = fs
    .readdirSync(workspace)
    .find((file) => file.endsWith('.tgz'));

  if (!tarball) {
    throw new Error('npm pack produced no tarball');
  }

  fs.cpSync(FIXTURE, app, {
    recursive: true,
    filter: (source) =>
      !['node_modules', 'dist', '.expo'].includes(path.basename(source)),
  });

  const manifestPath = path.join(app, 'package.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  manifest.dependencies['cpk-ui'] = `file:${path.join(workspace, tarball)}`;
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  const implementations = path.join(app, 'src', 'impls');

  fs.writeFileSync(
    path.join(implementations, 'cpk-ui-root.tsx'),
    withRootImports(
      fs.readFileSync(path.join(implementations, 'cpk-ui.tsx'), 'utf8'),
    ),
  );

  run('bun', ['install'], app);

  if (fs.lstatSync(path.join(app, 'node_modules', 'cpk-ui')).isSymbolicLink()) {
    throw new Error('cpk-ui was linked, not installed from the tarball');
  }

  run('bun', ['run', 'typecheck'], app);

  for (const name of names) {
    run(
      'bun',
      [
        'x',
        'expo',
        'export',
        '--platform',
        'web',
        '--output-dir',
        path.join('dist', name),
        '--clear',
      ],
      app,
      {BENCH_IMPL: name},
    );
  }
}

/** Runs in the page: what the mounted screen put in the document. */
function inspectScreen() {
  const screen = document.querySelector('[data-testid="screen"]');
  const count = (selector) => screen.querySelectorAll(selector).length;
  const colors = new Set();

  for (const element of screen.querySelectorAll('*')) {
    const style = getComputedStyle(element);

    colors.add(`${style.color}|${style.backgroundColor}|${style.borderColor}`);
  }

  return {
    elements: count('*'),
    buttons: count('button, [role="button"]'),
    fields: count(
      'input:not([type="checkbox"]):not([type="hidden"]), textarea',
    ),
    checkboxes: count(
      '[role="checkbox"], input[type="checkbox"]:not([role="switch"])',
    ),
    switches: count('[role="switch"]'),
    colors: [...colors].sort().join(' '),
  };
}

/** Fails when a screen did not render what it is measured for. */
function checkScreen(screen, found) {
  const expected = {
    list: {buttons: 500},
    form: {fields: 30, checkboxes: 10, switches: 10, buttons: 1},
    update: {buttons: 500},
  }[screen];

  for (const [what, count] of Object.entries(expected)) {
    if (found[what] < count) {
      throw new Error(
        `the ${screen} screen has ${found[what]} ${what}, expected ${count}`,
      );
    }
  }
}

/**
 * One fresh page load of one implementation: mounts one screen for the first
 * time, then repeats the mount, and on the update screen the re-renders and
 * the theme switch.
 */
async function measureScreen(browser, port, name, screen, logged) {
  const context = await browser.newContext({viewport: VIEWPORT});
  const page = await context.newPage();
  const errors = [];

  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      logged.add(`${message.type()}: ${message.text()}`);
    }
  });

  try {
    const session = await context.newCDPSession(page);

    await session.send('Emulation.setCPUThrottlingRate', {rate: CPU_THROTTLE});
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction(() => window.__bench !== undefined, null, {
      timeout: 60_000,
    });

    const built = await page.evaluate(() => window.__bench.implementation);

    if (built !== name) {
      throw new Error(`the build contains the implementation ${built}`);
    }

    // Lets the provider finish what it starts after its first render, and
    // collects garbage so a collection is less likely inside a measurement.
    const settle = () =>
      page.evaluate(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        window.gc();
      });
    const timed = async (work, argument) => {
      await settle();

      return page.evaluate(work, argument);
    };

    const first = await timed((name) => window.__bench.mount(name), screen);
    const dom = await page.evaluate(inspectScreen);

    checkScreen(screen, dom);

    const samples = {first: [first], repeat: []};

    for (let repeat = 0; repeat < REPEATS; repeat += 1) {
      await page.evaluate(() => window.__bench.unmount());
      samples.repeat.push(
        await timed((name) => window.__bench.mount(name), screen),
      );
    }

    if (screen === 'update') {
      const themes = await page.evaluate(() => window.__bench.themes);

      samples.rerender = [];
      samples.theme = [];

      for (let repeat = 0; repeat < REPEATS; repeat += 1) {
        samples.rerender.push(
          await timed((times) => window.__bench.rerender(times), RERENDERS),
        );
      }

      const counted = await page
        .getByText(`Count ${RERENDERS * REPEATS}`, {exact: true})
        .count();

      if (counted !== 1) {
        throw new Error('the counter label did not follow the re-renders');
      }

      for (let repeat = 0; themes && repeat < REPEATS; repeat += 1) {
        samples.theme.push(await timed(() => window.__bench.setDark(true)));

        const dark = await page.evaluate(inspectScreen);

        if (dark.colors === dom.colors) {
          throw new Error('the theme switch changed no color on the screen');
        }

        await page.evaluate(() => window.__bench.setDark(false));
      }
    }

    if (errors.length > 0) {
      throw new Error(`the page threw:\n${errors.join('\n')}`);
    }

    return {dom, samples};
  } finally {
    await context.close();
  }
}

/**
 * Measures every implementation. The rounds are interleaved: round one loads
 * every screen of every implementation once, then round two, so a slow minute
 * of the machine does not land on one library.
 */
async function measure(app, names) {
  const {chromium} = require('playwright');
  const browser = await chromium.launch({args: ['--js-flags=--expose-gc']});
  const servers = {};
  const results = {};

  try {
    for (const name of names) {
      servers[name] = await serve(path.join(app, 'dist', name));
      results[name] = {dom: {}, samples: {}, logged: new Set()};
    }

    for (let round = 0; round < RUNS; round += 1) {
      const started = Date.now();

      for (const name of names) {
        for (const screen of SCREENS) {
          let measured;

          try {
            measured = await measureScreen(
              browser,
              servers[name].address().port,
              name,
              screen,
              results[name].logged,
            );
          } catch (error) {
            throw new Error(`${name}: ${error.message}`);
          }

          results[name].dom[screen] = measured.dom.elements;

          const samples = (results[name].samples[screen] ||= {});

          for (const [kind, timings] of Object.entries(measured.samples)) {
            (samples[kind] ||= []).push(...timings);
          }
        }
      }

      pass(`Round ${round + 1} of ${RUNS}`, started);
    }

    for (const name of names) {
      results[name].logged = [...results[name].logged];

      for (const message of results[name].logged) {
        console.log(`\x1b[33m!\x1b[0m  ${name} logged ${message}`);
      }
    }

    return {results, chromium: browser.version()};
  } finally {
    await browser.close();
    Object.values(servers).forEach((server) => server.close());
  }
}

function quantile(sorted, fraction) {
  const position = (sorted.length - 1) * fraction;
  const below = Math.floor(position);
  const above = Math.ceil(position);

  return sorted[below] + (sorted[above] - sorted[below]) * (position - below);
}

/** The median of the samples, with the quartiles as the spread. */
function summary(timings, key) {
  if (!timings || timings.length === 0) return undefined;

  const sorted = timings.map((timing) => timing[key]).sort((a, b) => a - b);

  return {
    median: quantile(sorted, 0.5),
    low: quantile(sorted, 0.25),
    high: quantile(sorted, 0.75),
    samples: sorted.length,
  };
}

function formatTime(stats) {
  if (!stats) return 'n/a';

  const digits = stats.median < 10 ? 1 : 0;

  return `${stats.median.toFixed(digits)} (${stats.low.toFixed(digits)}-${stats.high.toFixed(digits)})`;
}

function formatKb(bytes) {
  return Math.round(bytes / 1024).toLocaleString('en-US');
}

/** A Markdown table, padded so it also reads well in a terminal. */
function table(header, rows) {
  const widths = header.map((title, column) =>
    Math.max(title.length, ...rows.map((row) => row[column].length)),
  );
  const line = (cells) =>
    `| ${cells
      .map((cell, column) =>
        column === 0
          ? cell.padEnd(widths[column])
          : cell.padStart(widths[column]),
      )
      .join(' | ')} |`;
  const rule = widths.map((width, column) =>
    column === 0 ? '-'.repeat(width) : `${'-'.repeat(width - 1)}:`,
  );

  return [line(header), `| ${rule.join(' | ')} |`, ...rows.map(line)].join(
    '\n',
  );
}

function report(data) {
  const {implementations} = data;
  const sections = [];
  const timeTable = (title, note, columns) => {
    sections.push(
      `### ${title}\n\n${note}\n\n${table(
        ['Implementation', ...columns.map((column) => column.title)],
        implementations.map((implementation) => [
          implementation.label,
          ...columns.map((column) =>
            formatTime(
              summary(
                implementation.samples[column.screen]?.[column.kind],
                column.key,
              ),
            ),
          ),
        ]),
      )}`,
    );
  };
  const mountColumns = (kind, key) => [
    {title: 'List, 500 rows', screen: 'list', kind, key},
    {title: 'Form, 51 controls', screen: 'form', kind, key},
    {title: '500 buttons', screen: 'update', kind, key},
  ];
  const updateColumns = (key) => [
    {title: `${RERENDERS} re-renders`, screen: 'update', kind: 'rerender', key},
    {title: 'Light to dark theme', screen: 'update', kind: 'theme', key},
  ];
  const unit = 'Milliseconds, median (first quartile-third quartile).';

  sections.push(
    `### Bundle size\n\nKilobytes of JavaScript in the production web export. "Added" is the difference from the baseline.\n\n${table(
      ['Implementation', 'Version', 'Raw', 'Gzip', 'Added raw', 'Added gzip'],
      implementations.map((implementation) => [
        implementation.label,
        implementation.version || '',
        formatKb(implementation.bundle.raw),
        formatKb(implementation.bundle.gzip),
        implementation.name === BASELINE
          ? ''
          : `+${formatKb(implementation.bundle.addedRaw)}`,
        implementation.name === BASELINE
          ? ''
          : `+${formatKb(implementation.bundle.addedGzip)}`,
      ]),
    )}`,
  );
  timeTable(
    'First mount, until React commits',
    `The first mount of the screen after a page load. ${unit}`,
    mountColumns('first', 'commit'),
  );
  timeTable(
    'First mount, until the frame is drawn',
    `The same mounts, measured until the browser has drawn the frame. ${unit}`,
    mountColumns('first', 'paint'),
  );
  timeTable(
    'Repeated mount, until React commits',
    `The screen is unmounted and mounted again in the same page. ${unit}`,
    mountColumns('repeat', 'commit'),
  );
  timeTable(
    'Repeated mount, until the frame is drawn',
    unit,
    mountColumns('repeat', 'paint'),
  );
  timeTable(
    'Update, until React commits',
    `500 mounted buttons. The parent re-renders ${RERENDERS} times with a prop only a counter label uses, then the theme changes. ${unit}`,
    updateColumns('commit'),
  );
  timeTable('Update, until the frame is drawn', unit, updateColumns('paint'));
  sections.push(
    `### Elements in the document\n\nHow many DOM elements each mounted screen consists of.\n\n${table(
      ['Implementation', 'List', 'Form', '500 buttons'],
      implementations.map((implementation) => [
        implementation.label,
        ...SCREENS.map((screen) =>
          (implementation.dom[screen] ?? 0).toLocaleString('en-US'),
        ),
      ]),
    )}`,
  );

  const {environment, options, versions} = data;

  return [
    `## Results of ${data.date}`,
    `${options.runs} page ${options.runs === 1 ? 'load' : 'loads'} for each screen of each implementation, ${options.repeats} repeats in each load, CPU slowed down ${options.cpuThrottle} times, viewport ${options.viewport.width} by ${options.viewport.height}.`,
    `${environment.chromium}, Node ${environment.node}, ${environment.machine}.`,
    Object.entries(versions)
      .map(([name, version]) => `${name} ${version}`)
      .join(', ') + '.',
    ...sections,
  ].join('\n\n');
}

async function main() {
  const names = selectedImplementations();

  if (!Number.isInteger(RUNS) || RUNS < 1) {
    throw new Error('--runs takes a whole number of page loads, 1 or more');
  }

  if (!REUSED && !fs.existsSync(path.join(LIB, 'index.js'))) {
    throw new Error('lib/index.js not found. Run `bun run build` first.');
  }

  const workspace =
    REUSED || fs.mkdtempSync(path.join(os.tmpdir(), 'cpk-ui-benchmark-'));
  const app = path.join(workspace, 'app');

  try {
    if (!REUSED) {
      build(workspace, names);
    }

    const missing = names.filter(
      (name) => !fs.existsSync(path.join(app, 'dist', name, 'index.html')),
    );

    if (missing.length > 0) {
      throw new Error(`No build of ${missing.join(', ')} in ${app}`);
    }

    const baseline = bundleSize(path.join(app, 'dist', BASELINE));
    const {results, chromium} = await measure(app, names);
    const cpu = os.cpus();
    const data = {
      date: new Date().toISOString().slice(0, 10),
      options: {
        runs: RUNS,
        repeats: REPEATS,
        rerenders: RERENDERS,
        cpuThrottle: CPU_THROTTLE,
        viewport: VIEWPORT,
      },
      environment: {
        chromium: `Chromium ${chromium}`,
        node: process.version.replace(/^v/, ''),
        machine: `${cpu[0].model}, ${cpu.length} cores, ${Math.round(os.totalmem() / 2 ** 30)} GB, ${os.platform()} ${os.arch()}`,
      },
      versions: {
        ...Object.fromEntries(
          SHARED_PACKAGES.map((name) => [name, installedVersion(app, name)]),
        ),
        metro: bundlerVersion(app),
      },
      implementations: names.map((name) => {
        const bundle = bundleSize(path.join(app, 'dist', name));
        const {label, packages} = IMPLEMENTATIONS[name];

        if (bundle.raw === 0) {
          throw new Error(`${name}: the web export has no JavaScript bundle`);
        }

        return {
          name,
          label,
          version: packages[0] ? installedVersion(app, packages[0]) : '',
          packages: Object.fromEntries(
            packages.map((dependency) => [
              dependency,
              installedVersion(app, dependency),
            ]),
          ),
          bundle: {
            ...bundle,
            addedRaw: bundle.raw - baseline.raw,
            addedGzip: bundle.gzip - baseline.gzip,
          },
          ...results[name],
        };
      }),
    };
    const markdown = report(data);

    fs.mkdirSync(OUT, {recursive: true});
    fs.writeFileSync(path.join(OUT, 'benchmark.md'), `${markdown}\n`);
    fs.writeFileSync(
      path.join(OUT, 'benchmark.json'),
      `${JSON.stringify(data, null, 2)}\n`,
    );

    console.log(`\n${markdown}\n`);
    console.log(
      `\x1b[32m✓ Wrote benchmark.md and benchmark.json to ${OUT}\x1b[0m\n`,
    );
  } finally {
    if (KEEP || REUSED) {
      console.log(`Kept ${workspace}`);
    } else {
      fs.rmSync(workspace, {recursive: true, force: true});
    }
  }
}

main().catch((error) => {
  console.error(`\n\x1b[31m✗ ${error.message}\x1b[0m\n`);
  process.exit(1);
});
