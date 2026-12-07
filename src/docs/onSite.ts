const REPOSITORY = 'https://github.com/crossplatformkorea/cpk-ui/blob/main/';

/**
 * A guide from `docs/` as it should read on the documentation site: its
 * relative links, which only resolve in the repository, point at the
 * repository.
 *
 * @param base The folder the guide lives in, relative to the repository root.
 */
export function onSite(markdown: string, base: string): string {
  return markdown.replace(
    /\]\((\.\.?\/[^)]+)\)/g,
    (_link, target: string) =>
      `](${new URL(target, `${REPOSITORY}${base}`).href})`,
  );
}
