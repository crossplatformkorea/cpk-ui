import React, {useEffect, useState, type ReactElement} from 'react';
import {useWindowDimensions} from 'react-native';
import {ThemeProvider as KStyledThemeProvider} from 'kstyled';
import type {DefaultTheme} from 'kstyled';

import type {CpkTheme, ThemeParam} from '../utils/theme';
import {dark, light} from '../utils/colors';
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

const genTheme = (type: ThemeType, themeParam: ThemeParam): any => {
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

export function ThemeProvider({
  children,
  initialThemeType,
  customTheme = {},
  responsiveDesignMode = 'mobile-first',
}: ThemeProps): ReactElement {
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

  useEffect(() => {
    if (initialThemeType) {
      setThemeType(initialThemeType);
    } else {
      setThemeType(colorScheme);
    }
  }, [colorScheme, initialThemeType]);

  const changeThemeType = (themeTypeProp?: ThemeTypeState): void => {
    if (!themeTypeProp) {
      setThemeType(themeType === 'light' ? 'dark' : 'light');

      return;
    }

    setThemeType(themeTypeProp);
  };

  const baseTheme = {
    light: genTheme('light', customTheme),
    dark: genTheme('dark', customTheme),
  }[themeType || 'light'];

  const media = {
    isPortrait,
    isMobile,
    isTablet,
    isDesktop,
  };

  const theme = {
    ...baseTheme,
    ...media,
  } as DefaultTheme & CpkTheme;

  return (
    <CpkProvider
      value={{
        media,
        themeType,
        changeThemeType,
        theme,
      }}
    >
      <KStyledThemeProvider theme={theme}>{children}</KStyledThemeProvider>
    </CpkProvider>
  );
}

export {useCtx as useTheme};
