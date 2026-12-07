import {onSite} from './onSite';

describe('onSite', () => {
  it('points links that only resolve in the repository at the repository', () => {
    expect(
      onSite('See [Performance](../PERFORMANCE.md).', 'docs/guides/'),
    ).toBe(
      'See [Performance](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/PERFORMANCE.md).',
    );
    expect(onSite('[theming](./guides/theming.md)', 'docs/')).toBe(
      '[theming](https://github.com/crossplatformkorea/cpk-ui/blob/main/docs/guides/theming.md)',
    );
  });

  it('leaves absolute links and anchors alone', () => {
    const text = '[semver](https://semver.org) and [below](#deprecation)';

    expect(onSite(text, 'docs/')).toBe(text);
  });
});
