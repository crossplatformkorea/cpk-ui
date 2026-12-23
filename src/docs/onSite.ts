const REPOSITORY = 'https://github.com/crossplatformkorea/cpk-ui/blob/main/';

/**
 * The files in `docs/` that are also a page of the documentation site, with
 * the title of that page. A link from one guide to another stays on the site.
 */
export const SITE_PAGES: Record<string, string> = {
  'docs/guides/installation.md': 'Getting started/Installation',
  'docs/guides/usage.md': 'Getting started/Usage',
  'docs/SUPPORT.md': 'Getting started/Supported versions',
  'docs/guides/customization.md': 'Customization/Customizing a component',
  'docs/guides/theming.md': 'Customization/Theming',
  'docs/guides/responsive.md': 'Customization/Responsive layout',
  'docs/guides/accessibility.md': 'Guides/Accessibility',
  'docs/PERFORMANCE.md': 'Guides/Performance',
  'docs/BENCHMARK.md': 'Guides/Benchmark',
  'docs/guides/reorderable-list.md': 'Guides/ReorderableList',
  'docs/guides/alert-dialog.md': 'Guides/AlertDialog custom slots',
  'docs/guides/migrating-to-1.0.md': 'Guides/Migrating from 0.9 to 1.0',
  'docs/VERSIONING.md': 'Guides/Versioning',
  'docs/releases/1.0.0-alpha.0.md': 'Releases/1.0.0 alpha 0',
  'docs/releases/1.0.0-alpha.1.md': 'Releases/1.0.0 alpha 1',
  'docs/releases/1.0.0.md': 'Releases/1.0.0',
  'docs/releases/1.1.0.md': 'Releases/1.1.0',
  'docs/releases/1.1.1.md': 'Releases/1.1.1',
};

/** The address of a documentation page, from its title, as Storybook derives it. */
export function pageLink(title: string): string {
  const id = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return `./?path=/docs/${id}--docs`;
}

/**
 * A guide from `docs/` as it should read on the documentation site. Its
 * relative links only resolve in the repository: one to a file that is a page
 * of the site points at that page, and any other at the repository.
 *
 * @param base The folder the guide lives in, relative to the repository root.
 */
export function onSite(markdown: string, base: string): string {
  return markdown.replace(/\]\((\.\.?\/[^)]+)\)/g, (_link, target: string) => {
    const {href, pathname} = new URL(target, `${REPOSITORY}${base}`);
    const file = pathname.slice(new URL(REPOSITORY).pathname.length);
    const title = SITE_PAGES[file];

    return `](${title ? pageLink(title) : href})`;
  });
}
