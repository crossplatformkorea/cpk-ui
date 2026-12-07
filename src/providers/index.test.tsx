import React, {memo, type ReactElement} from 'react';
import {StyleSheet, Text} from 'react-native';
import {act, render, screen} from '@testing-library/react-native';
import {useFonts} from 'expo-font';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {
  CpkProvider,
  DEFAULT_FONT_LOAD_TIMEOUT,
  FontLoadTimeoutError,
  useCPK,
} from '.';
import {Typography} from '../components/uis/Typography/Typography';
import {pretendard} from '../fonts/pretendard';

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

type FontsResult = ReturnType<typeof useFonts>;

const mockedUseFonts = jest.mocked(useFonts);

function setFonts(result: FontsResult): void {
  mockedUseFonts.mockReturnValue(result);
}

function Child(): ReactElement {
  const {assetLoaded} = useCPK();

  return (
    <Text testID="child">{assetLoaded ? 'fonts loaded' : 'fallback font'}</Text>
  );
}

function renderProvider(
  props: Omit<React.ComponentProps<typeof CpkProvider>, 'children'> = {},
): ReturnType<typeof render> {
  return render(
    <CpkProvider {...props}>
      <Child />
    </CpkProvider>,
  );
}

describe('CpkProvider font loading', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    mockedUseFonts.mockReset();
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it('waits for the bundled fonts before mounting children', () => {
    setFonts([false, null]);
    const onFontError = jest.fn();

    const {rerender} = renderProvider({onFontError});

    expect(screen.queryByTestId('child')).toBeNull();
    expect(screen.getByLabelText('Loading')).toBeTruthy();

    setFonts([true, null]);
    rerender(
      <CpkProvider onFontError={onFontError}>
        <Child />
      </CpkProvider>,
    );

    expect(screen.getByTestId('child')).toHaveTextContent('fonts loaded');

    act(() => {
      jest.advanceTimersByTime(DEFAULT_FONT_LOAD_TIMEOUT * 2);
    });

    expect(onFontError).not.toHaveBeenCalled();
  });

  it('mounts children with the fallback font when the fonts fail', () => {
    const error = new Error('font file missing');
    setFonts([false, error]);
    const onFontError = jest.fn();

    renderProvider({onFontError});

    expect(screen.getByTestId('child')).toHaveTextContent('fallback font');
    expect(onFontError).toHaveBeenCalledTimes(1);
    expect(onFontError).toHaveBeenCalledWith(error);
  });

  it('warns in development when no onFontError is given', () => {
    const error = new Error('font file missing');
    setFonts([false, error]);

    renderProvider();

    expect(screen.getByTestId('child')).toBeTruthy();
    expect(warn).toHaveBeenCalledWith(
      'cpk-ui: rendering with the platform fallback font.',
      error,
    );
  });

  it('falls back once a load that never settles passes the timeout', () => {
    setFonts([false, null]);
    const onFontError = jest.fn();

    renderProvider({onFontError, fontLoadTimeout: 3000});

    act(() => {
      jest.advanceTimersByTime(2999);
    });

    expect(screen.queryByTestId('child')).toBeNull();
    expect(onFontError).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(screen.getByTestId('child')).toHaveTextContent('fallback font');
    expect(onFontError).toHaveBeenCalledTimes(1);
    expect(onFontError.mock.calls[0][0]).toBeInstanceOf(FontLoadTimeoutError);
  });

  it('uses a default timeout so a stalled load cannot hang the app', () => {
    setFonts([false, null]);

    renderProvider({onFontError: jest.fn()});

    act(() => {
      jest.advanceTimersByTime(DEFAULT_FONT_LOAD_TIMEOUT);
    });

    expect(screen.getByTestId('child')).toBeTruthy();
  });

  it('keeps waiting when fontLoadTimeout is Infinity', () => {
    setFonts([false, null]);
    const onFontError = jest.fn();

    renderProvider({onFontError, fontLoadTimeout: Infinity});

    act(() => {
      jest.advanceTimersByTime(DEFAULT_FONT_LOAD_TIMEOUT * 10);
    });

    expect(screen.queryByTestId('child')).toBeNull();
    expect(onFontError).not.toHaveBeenCalled();
  });
});

describe('CpkProvider text font', () => {
  const font = {
    files: {Brand: 11, 'Brand-Bold': 12},
    families: {normal: 'Brand', bold: 'Brand-Bold'},
  };

  function FontProbe(): ReactElement {
    return (
      <>
        <Typography.Body1 testID="body">Body</Typography.Body1>
        <Typography.Heading1 testID="heading">Heading</Typography.Heading1>
      </>
    );
  }

  function fontFamilyOf(testID: string): string | undefined {
    return StyleSheet.flatten(screen.getByTestId(testID).props.style)
      .fontFamily;
  }

  beforeEach(() => {
    mockedUseFonts.mockReset();
    setFonts([true, null]);
  });

  it('loads only the icon font and leaves the platform font by default', () => {
    render(
      <CpkProvider>
        <FontProbe />
      </CpkProvider>,
    );

    expect(Object.keys(mockedUseFonts.mock.calls[0][0])).toEqual(['cpk']);
    expect(fontFamilyOf('body')).toBeUndefined();
    expect(fontFamilyOf('heading')).toBeUndefined();
  });

  it('loads the given font files and applies their families', () => {
    render(
      <CpkProvider font={font}>
        <FontProbe />
      </CpkProvider>,
    );

    expect(mockedUseFonts.mock.calls[0][0]).toMatchObject(font.files);
    expect(Object.keys(mockedUseFonts.mock.calls[0][0])).toContain('cpk');
    expect(fontFamilyOf('body')).toBe('Brand');
    expect(fontFamilyOf('heading')).toBe('Brand-Bold');
  });

  it('returns to the platform font when a provider mounts without one', () => {
    const {unmount} = render(
      <CpkProvider font={font}>
        <FontProbe />
      </CpkProvider>,
    );

    unmount();
    render(
      <CpkProvider>
        <FontProbe />
      </CpkProvider>,
    );

    expect(fontFamilyOf('body')).toBeUndefined();
  });

  it('ships Pretendard as a ready font with a file for every family', () => {
    expect(Object.keys(pretendard.files).sort()).toEqual(
      Object.values(pretendard.families).sort(),
    );
  });
});

describe('CpkProvider safe area', () => {
  function Insets(): ReactElement {
    const {top, bottom} = useSafeAreaInsets();

    return <Text testID="insets">{`${top}/${bottom}`}</Text>;
  }

  it('mounts children before the native view reports insets', () => {
    mockedUseFonts.mockReturnValue([true, null]);

    render(
      <CpkProvider>
        <Insets />
      </CpkProvider>,
    );

    expect(screen.getByTestId('insets')).toHaveTextContent('47/34');
  });
});

describe('CpkProvider render stability', () => {
  type Reading = ReturnType<typeof useCPK>;

  const readings: Reading[] = [];

  // Renders only when its own inputs change: each reading is a render the
  // context caused.
  const Reader = memo(function Reader(): ReactElement {
    readings.push(useCPK());

    return <Text>reader</Text>;
  });

  const reader = <Reader />;

  beforeEach(() => {
    readings.length = 0;
    mockedUseFonts.mockReturnValue([true, null]);
  });

  it('does not re-render readers when the provider renders again', () => {
    render(<CpkProvider>{reader}</CpkProvider>);
    screen.rerender(<CpkProvider>{reader}</CpkProvider>);
    screen.rerender(<CpkProvider>{reader}</CpkProvider>);

    expect(readings).toHaveLength(1);
  });

  it('keeps snackbar and alertDialog stable across a theme change', () => {
    render(<CpkProvider>{reader}</CpkProvider>);

    const {snackbar, alertDialog, changeThemeType} = readings[0];

    act(() => changeThemeType('dark'));

    const latest = readings[readings.length - 1];

    expect(latest.themeType).toBe('dark');
    expect(latest.snackbar).toBe(snackbar);
    expect(latest.alertDialog).toBe(alertDialog);
  });

  it('opens and closes the snackbar and the alert dialog through the context', () => {
    jest.useFakeTimers();
    render(<CpkProvider>{reader}</CpkProvider>);

    const {snackbar, alertDialog} = readings[0];

    act(() => snackbar.open({text: 'Saved'}));
    expect(screen.getByText('Saved')).toBeTruthy();

    act(() => {
      snackbar.close();
      jest.runAllTimers();
    });

    act(() => alertDialog.open({title: 'Delete the project?'}));
    expect(
      screen.getByText('Delete the project?', {includeHiddenElements: true}),
    ).toBeTruthy();

    act(() => {
      alertDialog.close();
      jest.runAllTimers();
    });
    expect(
      screen.queryByText('Delete the project?', {includeHiddenElements: true}),
    ).toBeNull();

    jest.useRealTimers();
  });
});
