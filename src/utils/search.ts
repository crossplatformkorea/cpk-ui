/**
 * What a search field compares: the text without the spaces around it, in
 * lower case.
 */
export function searchNeedle(query: string): string {
  return query.trim().toLocaleLowerCase();
}

/**
 * Whether one of `fields` contains `needle`, which comes from
 * `searchNeedle`. An empty needle matches everything.
 */
export function matchesSearch(needle: string, ...fields: string[]): boolean {
  return (
    needle.length === 0 ||
    fields.some((field) => field.toLocaleLowerCase().includes(needle))
  );
}
