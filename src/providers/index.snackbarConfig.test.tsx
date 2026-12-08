import React, {useEffect, useLayoutEffect, type ReactElement} from 'react';
import {StyleSheet, Text} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';
import {useFonts} from 'expo-font';

import {CpkProvider, useCPK} from '.';
import {light} from '../utils/colors';

jest.mock('expo-font', () => ({
  loadAsync: jest.fn().mockResolvedValue(true),
  isLoaded: jest.fn().mockReturnValue(true),
  useFonts: jest.fn(),
}));

// The real SafeAreaProvider, with the window metrics native code would expose.
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  initialWindowMetrics: {
    frame: {x: 0, y: 0, width: 390, height: 844},
    insets: {top: 47, right: 0, bottom: 34, left: 0},
  },
}));

type Reading = ReturnType<typeof useCPK>;

let reading: Reading;

function Reader(): ReactElement {
  reading = useCPK();

  return <Text>reader</Text>;
}

const surfaceColor = (): unknown =>
  StyleSheet.flatten(screen.getByTestId('snackbar-container').props.style)
    .backgroundColor;

describe('CpkProvider snackbarConfig', () => {
  beforeEach(() => {
    jest.mocked(useFonts).mockReturnValue([true, null]);
  });

  it('uses its options as the defaults of every open()', () => {
    render(
      <CpkProvider snackbarConfig={{color: 'danger', actionText: 'OK'}}>
        <Reader />
      </CpkProvider>,
    );

    act(() => reading.snackbar.open({text: 'Could not save'}));

    expect(screen.getByText('Could not save')).toBeTruthy();
    expect(surfaceColor()).toBe(light.button.danger.bg);
    expect(screen.getByRole('button', {name: 'OK'})).toBeTruthy();
  });

  it('lets an option of open() replace the default of the same name', () => {
    render(
      <CpkProvider snackbarConfig={{color: 'danger'}}>
        <Reader />
      </CpkProvider>,
    );

    act(() => reading.snackbar.open({color: 'success', text: 'Saved'}));

    expect(surfaceColor()).toBe(light.button.success.bg);
  });

  it('applies the default timer', () => {
    render(
      <CpkProvider snackbarConfig={{timer: 500}}>
        <Reader />
      </CpkProvider>,
    );

    act(() => reading.snackbar.open({text: 'Saved'}));
    act(() => jest.advanceTimersByTime(500));
    act(() => jest.advanceTimersByTime(300));

    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('follows a change of the config without a new snackbar object', () => {
    render(
      <CpkProvider snackbarConfig={{color: 'danger'}}>
        <Reader />
      </CpkProvider>,
    );
    const {snackbar} = reading;

    screen.rerender(
      <CpkProvider snackbarConfig={{color: 'info'}}>
        <Reader />
      </CpkProvider>,
    );

    expect(reading.snackbar).toBe(snackbar);

    act(() => snackbar.open({text: 'Updated'}));

    expect(surfaceColor()).toBe(light.button.info.bg);
  });

  it.each([
    ['an effect', useEffect],
    ['a layout effect', useLayoutEffect],
  ])(
    'gives the new config to a child that opens from %s in the same commit',
    (_name, useChildEffect) => {
      function Opener({text}: {text?: string}): ReactElement {
        const {snackbar} = useCPK();

        // It runs before the effects of the provider above it.
        useChildEffect(() => {
          if (text) snackbar.open({text});
        }, [snackbar, text]);

        return <Text>opener</Text>;
      }

      render(
        <CpkProvider snackbarConfig={{color: 'danger'}}>
          <Opener />
        </CpkProvider>,
      );

      // One commit changes the config and makes the child open.
      screen.rerender(
        <CpkProvider snackbarConfig={{color: 'success'}}>
          <Opener text="Saved" />
        </CpkProvider>,
      );

      expect(screen.getByText('Saved')).toBeTruthy();
      expect(surfaceColor()).toBe(light.button.success.bg);
    },
  );

  it('shows the theme defaults without a config', () => {
    render(
      <CpkProvider>
        <Reader />
      </CpkProvider>,
    );

    act(() => reading.snackbar.open({text: 'Saved'}));

    expect(surfaceColor()).toBe(light.button.primary.bg);
  });
});
