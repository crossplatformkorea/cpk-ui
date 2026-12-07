import {css} from 'kstyled';

// Guards the two test runs: `bun run test` must exercise compiled styles and
// `bun run test:runtime` must exercise kstyled's runtime parser. Without this
// a stale transform cache could make both runs test the same path.
describe('kstyled mode under test', () => {
  const style = (): object => css`
    flex: 1;
  `;

  it('matches the mode this run was started in', () => {
    // The compiler replaces the tagged template with a hoisted style object.
    const compiled = !style.toString().includes('css)`');

    expect(compiled).toBe(process.env.BABEL_ENV !== 'kstyled-runtime');
  });

  it('produces the same style either way', () => {
    expect(style()).toEqual({flex: 1});
  });
});
