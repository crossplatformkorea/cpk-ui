#!/usr/bin/env node

/**
 * Consumer Smoke Test
 *
 * Installs the packed npm tarball into a copy of examples/consumer, outside
 * this repository, then typechecks that app and exports its web bundle, with
 * and without the kstyled Babel plugin. This is the only check that resolves
 * cpk-ui the way an application does: through the published manifest, with
 * none of this repository's node_modules.
 *
 * Usage: node scripts/consumer-smoke.js [--keep]
 * Requires: bun run build
 */

const {execFileSync} = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const LIB = path.join(ROOT, 'lib');
const FIXTURE = path.join(ROOT, 'examples', 'consumer');
const KEEP = process.argv.includes('--keep');
const TIMEOUT_MS = 600_000;

function run(command, args, cwd) {
  const started = Date.now();

  try {
    execFileSync(command, args, {
      cwd,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: TIMEOUT_MS,
      env: {...process.env, CI: '1', EXPO_NO_TELEMETRY: '1'},
    });
  } catch (error) {
    const output = [error.stdout, error.stderr].filter(Boolean).join('\n');

    throw new Error(
      `${command} ${args.join(' ')} failed:\n${output || error.message}`,
    );
  }

  console.log(
    `\x1b[32m✓\x1b[0m  ${command} ${args.join(' ')} \x1b[90m(${Date.now() - started}ms)\x1b[0m`,
  );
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

function main() {
  if (!fs.existsSync(path.join(LIB, 'index.js'))) {
    throw new Error('lib/index.js not found. Run `bun run build` first.');
  }

  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cpk-ui-consumer-'));
  const app = path.join(workspace, 'app');

  try {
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

    run('bun', ['install'], app);

    const installed = path.join(app, 'node_modules', 'cpk-ui');

    if (fs.lstatSync(installed).isSymbolicLink()) {
      throw new Error('cpk-ui was linked, not installed from the tarball');
    }

    run('bun', ['run', 'typecheck'], app);
    run('bun', ['run', 'export:web'], app);

    const bundles = listFiles(path.join(app, 'dist')).filter((file) =>
      file.endsWith('.js'),
    );

    if (bundles.length === 0) {
      throw new Error('The web export produced no JavaScript bundle');
    }

    // The kstyled Babel plugin is optional. An app that never configured
    // Babel must bundle too.
    fs.rmSync(path.join(app, 'babel.config.js'));
    run(
      'bun',
      [
        'x',
        'expo',
        'export',
        '--platform',
        'web',
        '--output-dir',
        'dist-runtime',
        '--clear',
      ],
      app,
    );

    const size = bundles.reduce((sum, file) => sum + fs.statSync(file).size, 0);

    console.log(
      `\n\x1b[32m✓ Consumer app typechecks and bundles from ${tarball}\x1b[0m \x1b[90m(web bundle ${(size / 1024).toFixed(0)} kB)\x1b[0m\n`,
    );
  } finally {
    if (KEEP) {
      console.log(`Kept ${workspace}`);
    } else {
      fs.rmSync(workspace, {recursive: true, force: true});
    }
  }
}

try {
  main();
} catch (error) {
  console.error(`\n\x1b[31m✗ ${error.message}\x1b[0m\n`);
  process.exit(1);
}
