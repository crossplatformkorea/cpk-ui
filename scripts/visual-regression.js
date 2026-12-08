#!/usr/bin/env node

/**
 * Visual Regression
 *
 * Screenshots every story of two built Storybooks in headless Chromium, in
 * the light and the dark theme, and compares them pixel by pixel. The two
 * builds are the base and the head of a pull request, shot on the same
 * machine in the same run, so no image is kept in the repository.
 *
 * Each page asks for reduced motion, runs no CSS animation, loads nothing
 * from another host, and has a clock that is fixed at one date and only
 * moves when this script moves it. A story is shot at its full height.
 *
 * A story that differs is shot again in both builds. It counts as changed
 * only when the second pair differs too and each build agrees with itself.
 * A build that disagrees with itself is reported as unstable and skipped.
 *
 * Writes report.json and report.md to --out, and base.png, head.png and
 * diff.png for each changed story. Exits with 1 when a story changed, unless
 * --allow-changes is passed, and when a story stopped rendering.
 *
 * Usage: node scripts/visual-regression.js --base <dir> --head <dir>
 *        --out <dir> [--story <id-substring>] [--threshold <percent>]
 *        [--workers <count>] [--allow-changes]
 *
 *   --threshold  The percentage of pixels that may differ in a story that
 *                still counts as unchanged. 0 by default.
 *   --workers    How many stories are shot at once. Half the cores by
 *                default, 4 at most.
 *
 * Requires: two `bun run storybook:build` outputs, and
 *           `bunx playwright install chromium` once.
 */

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const {
  THEMES,
  classify,
  classifyError,
  differs,
  exitCode,
  pairStories,
  parseArguments,
  renderConsole,
  renderMarkdown,
  storyIds,
  summarize,
} = require('./visual-report');

const VIEWPORT = {width: 1024, height: 768};
// A story taller than the viewport is shot in a viewport of its own height.
const MAX_HEIGHT = 8000;
// The time in every page. It only passes when this script lets it, so a
// story that runs on a timer is shot at the same moment in both builds.
const FIXED_TIME = new Date('2026-01-15T12:00:00Z');
// How much page time a mounted story gets before the first screenshot, and
// the step it passes in. Entrance animations and short timers end within it.
const SETTLE_TIME = 1000;
const TIME_STEP = 50;
// Two color values this close look the same.
const CHANNEL_TOLERANCE = 2;
// A shot is taken once two screenshots in a row are identical. Between them
// the page gets one more step of its time and this much real time.
const SETTLE_INTERVAL = 100;
const SETTLE_ATTEMPTS = 20;
// Chromium repaints only the part of a tile that changed, over what was
// there. Edges that are antialiased twice, such as the rounded corners of an
// image that loads after the first paint, then depend on timing.
const BROWSER_ARGUMENTS = ['--disable-partial-raster'];

const STILL_CSS = `
  *, *::before, *::after {
    animation-delay: 0s !important;
    animation-duration: 0s !important;
    animation-iteration-count: 1 !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
    transition-delay: 0s !important;
    transition-duration: 0s !important;
  }
`;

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

function serve(directory) {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(request.url.split('?')[0]);
    const filePath = path.join(
      directory,
      pathname === '/' ? 'index.html' : pathname,
    );

    if (
      !filePath.startsWith(directory) ||
      !fs.existsSync(filePath) ||
      !fs.statSync(filePath).isFile()
    ) {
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

function readStoryIds(directory) {
  const indexPath = path.join(directory, 'index.json');

  if (!fs.existsSync(indexPath)) {
    throw new Error(
      `${indexPath} not found. Run \`bun run storybook:build\` first.`,
    );
  }

  return storyIds(JSON.parse(fs.readFileSync(indexPath, 'utf8')));
}

/** Empties a directory that holds an earlier report, and nothing else. */
function prepareOutput(directory) {
  if (fs.existsSync(directory) && fs.readdirSync(directory).length > 0) {
    if (!fs.existsSync(path.join(directory, 'report.json'))) {
      throw new Error(
        `${directory} is not empty and holds no earlier report. Pass an empty directory to --out.`,
      );
    }

    fs.rmSync(directory, {recursive: true});
  }

  fs.mkdirSync(directory, {recursive: true});
}

/**
 * One screenshot of one story in a viewport of the given height, taken once
 * the page stops changing, and the height of the document at that moment.
 */
async function shootAt(browser, origin, id, theme, height) {
  const context = await browser.newContext({
    colorScheme: theme,
    deviceScaleFactor: 1,
    locale: 'en-US',
    reducedMotion: 'reduce',
    timezoneId: 'UTC',
    viewport: {width: VIEWPORT.width, height},
  });

  try {
    // Only the build is served. A font or an image from another host would
    // make the result depend on the network.
    await context.route(
      (url) => url.origin !== origin,
      (route) => route.abort(),
    );

    const page = await context.newPage();

    // The clock is stopped before the page loads. A story mounts without
    // timers, so it mounts at exactly this time. The clock starts an hour
    // early because it runs until it is stopped.
    await page.clock.install({time: FIXED_TIME.getTime() - 3_600_000});
    await page.clock.pauseAt(FIXED_TIME);
    await page.goto(
      `${origin}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`,
    );
    await page.addStyleTag({content: STILL_CSS});
    // The provider shows a loading indicator until its fonts settle. The
    // story frame only mounts after that.
    await page.waitForSelector('[data-testid="story-frame"]', {
      timeout: 15_000,
    });
    await page.evaluate(async () => {
      // Runs in the page.
      // eslint-disable-next-line no-undef
      await document.fonts.ready;
    });

    for (let passed = 0; passed < SETTLE_TIME; passed += TIME_STEP) {
      await page.clock.runFor(TIME_STEP);
    }

    const options = {animations: 'disabled', caret: 'hide'};
    let image = await page.screenshot(options);

    for (let attempt = 0; attempt < SETTLE_ATTEMPTS; attempt += 1) {
      // Work that waited for a layout or an image asks for a frame late.
      await page.clock.runFor(TIME_STEP);
      await page.waitForTimeout(SETTLE_INTERVAL);

      const next = await page.screenshot(options);

      if (next.equals(image)) break;

      image = next;
    }

    return {
      image,
      // Runs in the page.
      // eslint-disable-next-line no-undef
      height: await page.evaluate(() => document.documentElement.scrollHeight),
    };
  } finally {
    await context.close();
  }
}

/**
 * One screenshot of a whole story. A full-page capture resizes the page while
 * it draws, and a component that measures itself may not come back the same.
 * So a story that does not fit the viewport is loaded again in a viewport
 * that holds all of it.
 */
async function shoot(browser, heights, origin, id, theme) {
  const key = `${origin} ${id} ${theme}`;
  const known = heights.get(key);
  const shot = await shootAt(
    browser,
    origin,
    id,
    theme,
    known ?? VIEWPORT.height,
  );

  if (known !== undefined || shot.height <= VIEWPORT.height) {
    return shot.image;
  }

  heights.set(key, Math.min(shot.height, MAX_HEIGHT));

  return (await shootAt(browser, origin, id, theme, heights.get(key))).image;
}

/**
 * Runs in a blank page. Counts the pixels of two PNG files that differ by
 * more than the tolerance in any channel, and draws them in red over a faded
 * copy of the second image, with a frame around the area that holds them.
 * Where only one image has pixels, they differ.
 */
/* eslint-disable no-undef */
async function comparePixels({base, head, tolerance, withDiff}) {
  const decode = async (data) => {
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));

    return createImageBitmap(new Blob([bytes], {type: 'image/png'}), {
      colorSpaceConversion: 'none',
      premultiplyAlpha: 'none',
    });
  };
  const [baseImage, headImage] = await Promise.all([
    decode(base),
    decode(head),
  ]);
  const width = Math.max(baseImage.width, headImage.width);
  const height = Math.max(baseImage.height, headImage.height);
  const read = (image) => {
    const context = new OffscreenCanvas(width, height).getContext('2d', {
      willReadFrequently: true,
    });

    context.drawImage(image, 0, 0);

    return context.getImageData(0, 0, width, height).data;
  };
  const basePixels = read(baseImage);
  const headPixels = read(headImage);
  const canvas = document.createElement('canvas');

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  const output = context.createImageData(width, height);
  const area = {left: width, top: height, right: -1, bottom: -1};
  let differing = 0;

  for (let offset = 0; offset < headPixels.length; offset += 4) {
    const changed =
      Math.abs(basePixels[offset] - headPixels[offset]) > tolerance ||
      Math.abs(basePixels[offset + 1] - headPixels[offset + 1]) > tolerance ||
      Math.abs(basePixels[offset + 2] - headPixels[offset + 2]) > tolerance ||
      Math.abs(basePixels[offset + 3] - headPixels[offset + 3]) > tolerance;

    if (changed) {
      const x = (offset / 4) % width;
      const y = Math.floor(offset / 4 / width);

      differing += 1;
      area.left = Math.min(area.left, x);
      area.top = Math.min(area.top, y);
      area.right = Math.max(area.right, x);
      area.bottom = Math.max(area.bottom, y);
      output.data[offset] = 255;
      output.data[offset + 1] = 0;
      output.data[offset + 2] = 64;
    } else {
      const gray =
        0.299 * headPixels[offset] +
        0.587 * headPixels[offset + 1] +
        0.114 * headPixels[offset + 2];
      const faded = 255 - (255 - gray) * 0.25;

      output.data[offset] = faded;
      output.data[offset + 1] = faded;
      output.data[offset + 2] = faded;
    }

    output.data[offset + 3] = 255;
  }

  context.putImageData(output, 0, 0);

  if (differing > 0) {
    // A few changed pixels are hard to find without the frame.
    context.strokeStyle = 'rgb(255, 0, 64)';
    context.lineWidth = 1;
    context.strokeRect(
      area.left - 5.5,
      area.top - 5.5,
      area.right - area.left + 12,
      area.bottom - area.top + 12,
    );
  }

  return {
    baseSize: {width: baseImage.width, height: baseImage.height},
    headSize: {width: headImage.width, height: headImage.height},
    area:
      differing > 0
        ? {
            x: area.left,
            y: area.top,
            width: area.right - area.left + 1,
            height: area.bottom - area.top + 1,
          }
        : undefined,
    differing,
    total: width * height,
    diff:
      withDiff && differing > 0
        ? canvas.toDataURL('image/png').split(',')[1]
        : undefined,
  };
}
/* eslint-enable no-undef */

async function compare(comparer, base, head, withDiff = false) {
  // The same bytes are the same pixels. Most stories end here.
  if (base.equals(head)) {
    return {differing: 0, total: 0};
  }

  return comparer.evaluate(comparePixels, {
    base: base.toString('base64'),
    head: head.toString('base64'),
    tolerance: CHANNEL_TOLERANCE,
    withDiff,
  });
}

async function runPool(jobs, workers, run) {
  const results = new Array(jobs.length);
  let next = 0;

  await Promise.all(
    Array.from({length: Math.min(workers, jobs.length)}, async () => {
      while (next < jobs.length) {
        const index = next;

        next += 1;
        results[index] = await run(jobs[index]);
      }
    }),
  );

  return results;
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const baseDirectory = path.resolve(options.base);
  const headDirectory = path.resolve(options.head);
  const outDirectory = path.resolve(options.out);
  const {shared, added, removed} = pairStories(
    readStoryIds(baseDirectory),
    readStoryIds(headDirectory),
    options.story,
  );

  if (shared.length + added.length + removed.length === 0) {
    throw new Error(
      options.story
        ? `No story id contains "${options.story}".`
        : 'The two builds list no stories.',
    );
  }

  prepareOutput(outDirectory);

  // Each job shoots both builds at once, so half the cores keeps them fed.
  const workers =
    options.workers ??
    Math.max(1, Math.min(4, Math.floor(os.availableParallelism() / 2)));
  const startedAt = Date.now();
  const {chromium} = require('playwright');
  const baseServer = await serve(baseDirectory);
  const headServer = await serve(headDirectory);
  const browser = await chromium.launch({args: BROWSER_ARGUMENTS});
  const origins = {
    base: `http://127.0.0.1:${baseServer.address().port}`,
    head: `http://127.0.0.1:${headServer.address().port}`,
  };
  let results;

  try {
    const comparer = await browser.newPage();
    // The height each tall story needs, so a second shot loads it once.
    const heights = new Map();
    const shootBoth = (id, theme) =>
      Promise.all(
        [origins.base, origins.head].map((origin) =>
          shoot(browser, heights, origin, id, theme).then(
            (image) => ({image}),
            (error) => ({error: error.message}),
          ),
        ),
      );

    results = await runPool(
      shared.flatMap((id) => THEMES.map((theme) => ({id, theme}))),
      workers,
      async ({id, theme}) => {
        let [base, head] = await shootBoth(id, theme);

        if (base.error || head.error) {
          [base, head] = await shootBoth(id, theme);
        }

        if (base.error || head.error) {
          return {
            id,
            theme,
            ...classifyError({baseError: base.error, headError: head.error}),
          };
        }

        const first = await compare(comparer, base.image, head.image);

        if (!differs(first, options.threshold)) {
          return {
            id,
            theme,
            ...classify({first, threshold: options.threshold}),
          };
        }

        const [baseAgain, headAgain] = await shootBoth(id, theme);

        if (baseAgain.error || headAgain.error) {
          return {
            id,
            theme,
            ...classifyError({
              baseError: baseAgain.error,
              headError: headAgain.error,
            }),
          };
        }

        const second = await compare(
          comparer,
          baseAgain.image,
          headAgain.image,
          true,
        );
        const verdict = classify({
          first,
          second,
          baseSelf: await compare(comparer, base.image, baseAgain.image),
          headSelf: await compare(comparer, head.image, headAgain.image),
          threshold: options.threshold,
        });

        if (verdict.status !== 'changed') {
          return {id, theme, ...verdict};
        }

        const directory = path.join(id, theme);
        const target = path.join(outDirectory, directory);

        fs.mkdirSync(target, {recursive: true});
        fs.writeFileSync(path.join(target, 'base.png'), baseAgain.image);
        fs.writeFileSync(path.join(target, 'head.png'), headAgain.image);
        fs.writeFileSync(
          path.join(target, 'diff.png'),
          Buffer.from(second.diff, 'base64'),
        );

        return {
          id,
          theme,
          ...verdict,
          area: second.area,
          baseSize: second.baseSize,
          headSize: second.headSize,
          directory,
        };
      },
    );
  } finally {
    await browser.close();
    baseServer.close();
    headServer.close();
  }

  const counts = summarize({results, added, removed});
  const report = {
    counts,
    results: results.filter((result) => result.status !== 'unchanged'),
    // Stories that differed once and matched on the second shot.
    retried: results
      .filter((result) => result.status === 'unchanged' && result.retried)
      .map((result) => `${result.id} (${result.theme})`),
    added,
    removed,
    allowChanges: options.allowChanges,
  };

  fs.writeFileSync(
    path.join(outDirectory, 'report.json'),
    `${JSON.stringify(
      {
        base: baseDirectory,
        head: headDirectory,
        viewport: VIEWPORT,
        threshold: options.threshold,
        seconds: Math.round((Date.now() - startedAt) / 1000),
        ...report,
      },
      null,
      2,
    )}\n`,
  );
  fs.writeFileSync(
    path.join(outDirectory, 'report.md'),
    renderMarkdown(report),
  );

  console.log(renderConsole(report));
  console.log(`\nReport: ${path.join(outDirectory, 'report.md')}`);

  process.exitCode = exitCode(counts, options.allowChanges);
}

main().catch((error) => {
  console.error(`\n\x1b[31m✗ ${error.message}\x1b[0m\n`);
  process.exit(1);
});
