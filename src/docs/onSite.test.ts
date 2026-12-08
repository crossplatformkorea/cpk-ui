import fs from 'fs';
import path from 'path';

import {onSite, pageLink, SITE_PAGES} from './onSite';

describe('onSite', () => {
  it('points a link to another page of the site at that page', () => {
    expect(
      onSite('See [Performance](../PERFORMANCE.md).', 'docs/guides/'),
    ).toBe('See [Performance](./?path=/docs/guides-performance--docs).');
    expect(onSite('[theming](./guides/theming.md#tokens)', 'docs/')).toBe(
      '[theming](./?path=/docs/customization-theming--docs)',
    );
  });

  it('points links that only resolve in the repository at the repository', () => {
    expect(onSite('[app](../../examples/consumer)', 'docs/guides/')).toBe(
      '[app](https://github.com/crossplatformkorea/cpk-ui/blob/main/examples/consumer)',
    );
    expect(onSite('[notes](./releases/0.8.0.md)', 'docs/')).toBe(
      '[notes](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/releases/0.8.0.md)',
    );
  });

  it('leaves absolute links and anchors alone', () => {
    const text = '[semver](https://semver.org) and [below](#deprecation)';

    expect(onSite(text, 'docs/')).toBe(text);
  });

  it('derives the address of a page the way Storybook does', () => {
    expect(pageLink('Guides/Migrating from 0.9 to 1.0')).toBe(
      './?path=/docs/guides-migrating-from-0-9-to-1-0--docs',
    );
  });
});

describe('SITE_PAGES', () => {
  const pages = fs
    .readdirSync(__dirname)
    .filter((file) => file.endsWith('.mdx'))
    .map((file) => fs.readFileSync(path.join(__dirname, file), 'utf8'))
    .flatMap((source) => {
      const file = /from '\.\.\/\.\.\/(docs\/[^']+)\?raw'/.exec(source)?.[1];
      const title = /<Meta title="([^"]+)" \/>/.exec(source)?.[1];

      return file ? [[file, title] as const] : [];
    });

  it('lists every file of docs that a page renders, under that page title', () => {
    expect(Object.fromEntries(pages)).toEqual(
      Object.fromEntries(
        Object.entries(SITE_PAGES).filter(([file]) =>
          pages.some(([rendered]) => rendered === file),
        ),
      ),
    );
    expect(
      pages.map(([file]) => file).filter((file) => !SITE_PAGES[file]),
    ).toEqual([]);
  });

  it('names only files that exist', () => {
    const root = path.join(__dirname, '..', '..');

    // The release notes of a version are written on its release branch.
    const missing = Object.keys(SITE_PAGES).filter(
      (file) =>
        !file.startsWith('docs/releases/') &&
        !fs.existsSync(path.join(root, file)),
    );

    expect(missing).toEqual([]);
  });
});
