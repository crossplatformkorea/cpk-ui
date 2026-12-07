import fs from 'fs';
import path from 'path';

import {dark, light} from './colors';

// docs/guides/theming.md lists every color token with its defaults. This
// keeps the guide from drifting when a token is added or a default changes.
describe('theming guide', () => {
  const guide = fs.readFileSync(
    path.resolve(__dirname, '../../docs/guides/theming.md'),
    'utf8',
  );

  const tokens = (
    theme: Record<string, unknown>,
    prefix = '',
  ): [string, string][] =>
    Object.entries(theme).flatMap(([key, value]) =>
      typeof value === 'string'
        ? [[`${prefix}${key}`, value] as [string, string]]
        : tokens(value as Record<string, unknown>, `${prefix}${key}.`),
    );

  it.each(tokens(light))('documents the light value of %s', (_name, value) => {
    expect(guide).toContain(value);
  });

  it.each(tokens(dark))('documents the dark value of %s', (_name, value) => {
    expect(guide).toContain(value);
  });

  it.each(
    tokens(light)
      .map(([name]) => name)
      // Button tokens are documented as a row per button, not per property.
      .map((name) => name.replace(/^(button\.\w+)\.(bg|text)$/, '$1')),
  )('names %s', (name) => {
    expect(guide).toContain(`\`${name}\``);
  });
});
