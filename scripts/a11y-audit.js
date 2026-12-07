#!/usr/bin/env node

/**
 * Accessibility Audit
 *
 * Opens every story of the built Storybook in headless Chromium, in the light
 * and the dark theme, and runs axe-core on it.
 *
 * scripts/a11y-baseline.json lists the violations that are known and why.
 * The audit fails on any violation outside the baseline, and on a baseline
 * entry that no longer occurs, so the baseline can only shrink.
 *
 * Usage: node scripts/a11y-audit.js [--dir doc-build] [--story <id-substring>]
 *        [--print-components]
 * Requires: bun run storybook:build, and `bunx playwright install chromium` once.
 */

const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const THEMES = ['light', 'dark'];
const BASELINE_PATH = path.join(__dirname, 'a11y-baseline.json');

// Rules about the page as a whole. A story is one component on a blank page,
// with no landmarks, headings or document title of its own.
const DISABLED_RULES = [
  'document-title',
  'html-has-lang',
  'landmark-one-main',
  'page-has-heading-one',
  'region',
];

const MIME_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

function readOption(name, fallback) {
  const index = process.argv.indexOf(name);

  return index === -1 ? fallback : process.argv[index + 1];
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

async function main() {
  const directory = path.resolve(ROOT, readOption('--dir', 'doc-build'));
  const only = readOption('--story');
  const indexPath = path.join(directory, 'index.json');

  if (!fs.existsSync(indexPath)) {
    throw new Error(
      `${path.relative(ROOT, indexPath)} not found. Run \`bun run storybook:build\` first.`,
    );
  }

  const stories = Object.values(
    JSON.parse(fs.readFileSync(indexPath, 'utf8')).entries,
  )
    .filter((entry) => entry.type === 'story')
    .filter((entry) => !only || entry.id.includes(only))
    .map((entry) => entry.id);

  if (stories.length === 0) {
    throw new Error(
      only
        ? `No story id contains "${only}".`
        : `${path.relative(ROOT, indexPath)} lists no stories.`,
    );
  }

  const {chromium} = require('playwright');
  const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), {
    encoding: 'utf8',
  });
  const server = await serve(directory);
  const browser = await chromium.launch();
  const origin = `http://127.0.0.1:${server.address().port}`;
  // rule id -> {id, help, impact, stories: Map(story -> evidence)}
  const findings = new Map();

  try {
    for (const theme of THEMES) {
      const page = await browser.newPage({colorScheme: theme});

      for (const id of stories) {
        await page.goto(
          `${origin}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`,
        );
        // The provider shows a loading indicator until its fonts settle. The
        // story frame only mounts after that, so wait for it, not for the
        // first child of the root.
        await page.waitForSelector('[data-testid="story-frame"]', {
          timeout: 30_000,
        });
        // Entrance animations settle before colors are judged.
        await page.waitForTimeout(400);
        await page.evaluate(axeSource);

        const violations = await page.evaluate(async (disabledRules) => {
          // Runs in the page, where axe was just injected.
          // eslint-disable-next-line no-undef
          const result = await window.axe.run('#storybook-root', {
            rules: Object.fromEntries(
              disabledRules.map((rule) => [rule, {enabled: false}]),
            ),
          });

          return result.violations.map((violation) => ({
            id: violation.id,
            help: violation.help,
            impact: violation.impact,
            example: violation.nodes[0].html.slice(0, 200),
            summary: violation.nodes[0].failureSummary,
            count: violation.nodes.length,
          }));
        }, DISABLED_RULES);

        for (const violation of violations) {
          const finding = findings.get(violation.id) ?? {
            id: violation.id,
            help: violation.help,
            impact: violation.impact,
            stories: new Map(),
          };

          // Each occurrence keeps its own evidence, so a report never shows
          // one story's markup next to another story's name.
          finding.stories.set(`${id} (${theme})`, {
            example: violation.example,
            summary: violation.summary,
          });
          findings.set(violation.id, finding);
        }
      }

      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log(
    `Checked ${stories.length} stories in ${THEMES.length} themes with axe-core.\n`,
  );

  if (process.argv.includes('--print-components')) {
    // For writing the baseline: which components each rule fails in.
    for (const finding of findings.values()) {
      const components = new Set(
        [...finding.stories.keys()].map((story) => story.split('--')[0]),
      );

      console.log(`${finding.id}: ${[...components].sort().join(', ')}`);
    }

    return;
  }

  // {rule: {reason, components: [story id up to "--", or "*"]}}
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  const isKnown = (rule, story) => {
    const components = baseline[rule]?.components ?? [];

    return (
      components.includes('*') || components.includes(story.split('--')[0])
    );
  };
  let failed = false;

  for (const finding of findings.values()) {
    const unexpected = [...finding.stories.keys()].filter(
      (story) => !isKnown(finding.id, story),
    );

    if (unexpected.length === 0) {
      continue;
    }

    failed = true;
    console.log(
      `\x1b[31m✗ ${finding.id}\x1b[0m (${finding.impact}): ${finding.help}`,
    );
    const evidence = finding.stories.get(unexpected[0]);

    console.log(`  ${evidence.example}`);
    console.log(`  ${evidence.summary.split('\n').slice(0, 3).join('\n  ')}`);
    console.log(`  in ${unexpected.length} stories:`);
    for (const story of unexpected.slice(0, 12)) {
      console.log(`    ${story}`);
    }
    if (unexpected.length > 12) {
      console.log(`    … and ${unexpected.length - 12} more`);
    }
    console.log();
  }

  // Only a full run can tell that a known violation is gone.
  if (!only) {
    for (const [rule, entry] of Object.entries(baseline)) {
      const seen = new Set(
        [...(findings.get(rule)?.stories.keys() ?? [])].map(
          (story) => story.split('--')[0],
        ),
      );
      const stale = entry.components.filter((component) =>
        component === '*' ? seen.size === 0 : !seen.has(component),
      );

      if (stale.length > 0) {
        failed = true;
        console.log(
          `\x1b[31m✗ ${rule}\x1b[0m no longer occurs in ${stale.join(', ')}. Remove it from scripts/a11y-baseline.json.\n`,
        );
      }
    }
  }

  const known = [...findings.values()].reduce(
    (count, finding) =>
      count +
      [...finding.stories.keys()].filter((story) => isKnown(finding.id, story))
        .length,
    0,
  );

  if (failed) {
    process.exitCode = 1;

    return;
  }

  console.log(
    `\x1b[32m✓ No new accessibility violations\x1b[0m \x1b[90m(${known} known, listed in scripts/a11y-baseline.json)\x1b[0m\n`,
  );
}

main().catch((error) => {
  console.error(`\n\x1b[31m✗ ${error.message}\x1b[0m\n`);
  process.exit(1);
});
