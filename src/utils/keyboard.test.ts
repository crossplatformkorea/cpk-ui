import {keyOf, pressOnSpace} from './keyboard';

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

describe('pressOnSpace', () => {
  it('presses on Space on the web and keeps the page from scrolling', () => {
    const onPress = jest.fn();
    const preventDefault = jest.fn();

    pressOnSpace(true, onPress).onKeyDown?.({key: ' ', preventDefault});

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('presses once while Space is held down', () => {
    const onPress = jest.fn();
    const preventDefault = jest.fn();
    const {onKeyDown} = pressOnSpace(true, onPress);

    onKeyDown?.({key: ' ', preventDefault});
    onKeyDown?.({key: ' ', preventDefault, repeat: true});
    onKeyDown?.({key: ' ', preventDefault, repeat: true});

    expect(onPress).toHaveBeenCalledTimes(1);
    // Every repeat would still scroll the page.
    expect(preventDefault).toHaveBeenCalledTimes(3);
  });

  it('leaves every other key to the element', () => {
    const onPress = jest.fn();
    const preventDefault = jest.fn();

    pressOnSpace(true, onPress).onKeyDown?.({key: 'Enter', preventDefault});

    expect(onPress).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it('adds nothing on native or without a press handler', () => {
    expect(pressOnSpace(false, jest.fn())).toEqual({});
    expect(pressOnSpace(true, undefined)).toEqual({});
  });
});
