import React, {type ReactElement} from 'react';
import {Text, useWindowDimensions} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';

import {useSizedByContent} from './useSizedByContent';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

function setWindow(width: number, height: number): void {
  jest
    .mocked(useWindowDimensions)
    .mockReturnValue({width, height, scale: 2, fontScale: 1});
}

let report: (room: number) => void = () => {};

function Probe(): ReactElement {
  const [style, reportLabelRoom] = useSizedByContent();

  report = reportLabelRoom;

  return <Text testID="style">{JSON.stringify(style ?? null)}</Text>;
}

const style = (): unknown =>
  JSON.parse(screen.getByTestId('style').props.children);

describe('useSizedByContent', () => {
  beforeEach(() => {
    setWindow(390, 844);
    render(<Probe />);
  });

  it('adds nothing while every part has room for its label', () => {
    act(() => report(93));
    act(() => report(4));

    expect(style()).toBeNull();
  });

  it('sizes the parts by their content once one has no room', () => {
    act(() => report(1.33));

    expect(style()).toEqual({
      flex: 0,
      flexBasis: 'auto',
      flexGrow: 1,
      flexShrink: 1,
    });
  });

  it('keeps that choice when the parts have grown', () => {
    act(() => report(0));
    act(() => report(36));

    expect(style()).not.toBeNull();
  });

  it('shares the width again when the window changes its width', () => {
    act(() => report(0));
    // The parts as wide as their content.
    act(() => report(36));

    setWindow(844, 390);
    screen.rerender(<Probe />);

    expect(style()).toBeNull();

    // Still in a parent as wide as its content: measured again, chosen again.
    act(() => report(0));

    expect(style()).not.toBeNull();
  });

  it('waits for the content-sized parts to be measured before it shares again', () => {
    act(() => report(0));

    // The window settles before the new layout is reported. Sharing the
    // width now would give the same layout as the last one reported, and
    // nothing would say that the parts have no room.
    setWindow(393, 852);
    screen.rerender(<Probe />);

    expect(style()).not.toBeNull();
  });

  it('keeps the choice when only the height changes, as with a keyboard', () => {
    act(() => report(0));

    setWindow(390, 500);
    screen.rerender(<Probe />);

    expect(style()).not.toBeNull();
  });
});
