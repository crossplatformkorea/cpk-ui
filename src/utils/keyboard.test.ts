import {keyOf} from './keyboard';

describe('keyOf', () => {
  it('reads the key from a DOM keyboard event (web)', () => {
    expect(keyOf({key: 'ArrowRight', preventDefault: () => undefined})).toBe(
      'ArrowRight',
    );
  });

  it('reads the key from a React Native key event (native)', () => {
    expect(keyOf({nativeEvent: {key: 'Home'}})).toBe('Home');
  });

  it('prefers the top-level key when both are present', () => {
    expect(keyOf({key: 'End', nativeEvent: {key: 'Home'}})).toBe('End');
  });

  it('returns undefined when the event carries no key', () => {
    expect(keyOf({})).toBeUndefined();
  });
});
