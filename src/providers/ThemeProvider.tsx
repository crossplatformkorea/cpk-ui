import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {useWindowDimensions} from 'react-native';
import {ThemeProvider as KStyledThemeProvider} from 'kstyled';
import type {DefaultTheme} from 'kstyled';

import type {CpkTheme, ThemeParam} from '../utils/theme';
import {dark, light, type Colors} from '../utils/colors';
import {useDebouncedColorScheme} from '../hooks/useDebouncedColorScheme';
import createCtx from '../utils/createCtx';

type ResponsiveDesignMode = 'mobile-first' | 'desktop-first';
export type ThemeType = 'light' | 'dark';

/**
 * The resolved scheme, or `null`/`undefined` before the system reports one.
 * Declared here because React Native 0.88 narrowed its own `ColorSchemeName` to
 * `'light' | 'dark'`, which would make this public type depend on the
 * consumer's React Native version.
 */
export type ThemeTypeState = ThemeType | null | undefined;

export type ThemeContext = {
  themeType: ThemeTypeState;
  media: {
    isPortrait: boolean;
    isMobile: boolean;
    isTablet: boolean;
    isDesktop: boolean;
  };
  theme: DefaultTheme & CpkTheme;
  changeThemeType: (themeType?: ThemeTypeState) => void;
};

const [useCtx, CpkProvider] = createCtx<ThemeContext>();

const MOBILE_MAX_WIDTH = 767;
const TABLET_MAX_WIDTH = 992;

export type ThemeProps = {
  children?: ReactElement;
  initialThemeType?: ThemeType;
  customTheme?: ThemeParam;
  /*
    @description
    default: mobile-first
    - mobile-first: mobile first responsive design mode
    - desktop-first: desktop first responsive design mode
  */
  responsiveDesignMode?: ResponsiveDesignMode;
};

const genTheme = (type: ThemeType, themeParam: ThemeParam): Colors => {
  const theme = type === 'light' ? light : dark;
  const customTheme = themeParam?.[type] || {};

  return {
    bg: {
      ...theme.bg,
      ...(customTheme.bg || {}),
    },
    role: {
      ...theme.role,
      ...(customTheme.role || {}),
    },
    text: {
      ...theme.text,
      ...(customTheme.text || {}),
    },
    button: {
      ...theme.button,
      primary: {
        ...theme.button.primary,
        ...(customTheme.button?.primary || {}),
      },
      secondary: {
        ...theme.button.secondary,
        ...(customTheme.button?.secondary || {}),
      },
      success: {
        ...theme.button.success,
        ...(customTheme.button?.success || {}),
      },
      warning: {
        ...theme.button.warning,
        ...(customTheme.button?.warning || {}),
      },
      danger: {
        ...theme.button.danger,
        ...(customTheme.button?.danger || {}),
      },
      info: {
        ...theme.button.info,
        ...(customTheme.button?.info || {}),
      },
      light: {
        ...theme.button.light,
        ...(customTheme.button?.light || {}),
      },
      disabled: {
        ...theme.button.disabled,
        ...(customTheme.button?.disabled || {}),
      },
    },
  };
};

const NO_CUSTOM_THEME: ThemeParam = {};

/**
 * The previous object while the new one has the same content. A custom theme
 * is often written inline, which makes it a new object on every render; this
 * keeps that from rebuilding the theme and re-rendering everything that reads
 * it.
 */
function useSameContent<T>(value: T): T {
  const previous = useRef({value, content: JSON.stringify(value)});
  const content = JSON.stringify(value);

  if (previous.current.content !== content) {
    previous.current = {value, content};
  }

  return previous.current.value;
}

export function ThemeProvider({
  children,
  initialThemeType,
  customTheme: customThemeProp = NO_CUSTOM_THEME,
  responsiveDesignMode = 'mobile-first',
}: ThemeProps): ReactElement {
  const customTheme = useSameContent(customThemeProp);
  const {width, height} = useWindowDimensions();
  const mobileFirst = responsiveDesignMode === 'mobile-first';

  const isPortrait = height >= width;
  const isMobile = mobileFirst || width <= MOBILE_MAX_WIDTH;
  const isTablet = mobileFirst
    ? width >= MOBILE_MAX_WIDTH
    : width > MOBILE_MAX_WIDTH && width <= TABLET_MAX_WIDTH;
  const isDesktop = !mobileFirst || width >= TABLET_MAX_WIDTH;

  const colorScheme = useDebouncedColorScheme();
  const [themeType, setThemeType] = useState<ThemeTypeState>(
    initialThemeType ?? colorScheme,
  );

  // With `initialThemeType` the system has no say: a change of its scheme must
  // not undo the theme the user chose with `changeThemeType`.
  const givenThemeType = initialThemeType ?? colorScheme;

  useEffect(() => {
    setThemeType(givenThemeType);
    // `initialThemeType` is listed too: adding or removing it starts over,
    // also when the system asks for the same theme.
  }, [givenThemeType, initialThemeType]);

  const changeThemeType = useCallback(
    (themeTypeProp?: ThemeTypeState): void => {
      setThemeType((current) =>
        // Without a scheme from the system the light theme is on screen.
        themeTypeProp ? themeTypeProp : current === 'dark' ? 'light' : 'dark',
      );
    },
    [],
  );

  // Everything below keeps its identity until what it is made of changes, so
  // a render of this provider (a parent re-rendering, a window resized within
  // the same size class) does not re-render every component that reads the
  // theme.
  const media = useMemo(
    () => ({isPortrait, isMobile, isTablet, isDesktop}),
    [isPortrait, isMobile, isTablet, isDesktop],
  );

  const theme = useMemo(
    () =>
      ({
        ...genTheme(themeType === 'dark' ? 'dark' : 'light', customTheme),
        ...media,
      }) as DefaultTheme & CpkTheme,
    [customTheme, media, themeType],
  );

  const context = useMemo(
    () => ({media, themeType, changeThemeType, theme}),
    [changeThemeType, media, theme, themeType],
  );

  return (
    <CpkProvider value={context}>
      <KStyledThemeProvider theme={theme}>{children}</KStyledThemeProvider>
    </CpkProvider>
  );
}

export {useCtx as useTheme};
