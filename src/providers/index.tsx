import React, {
  type MutableRefObject,
  useContext,
  useEffect,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {View} from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import {css} from 'kstyled';
import {useFonts} from 'expo-font';

import createCtx from '../utils/createCtx';
import {
  type ThemeContext,
  type ThemeProps,
  ThemeProvider,
  useTheme,
} from './ThemeProvider';
import Snackbar, {
  type SnackbarContext,
  type SnackbarOptions,
} from '../components/modals/Snackbar/Snackbar';
import AlertDialog, {
  type AlertDialogContext,
} from '../components/modals/AlertDialog/AlertDialog';
import {LoadingIndicator} from '../components/uis/LoadingIndicator/LoadingIndicator';
import {
  setProviderFontFamilies,
  type CpkFont,
} from '../components/uis/Typography/fontFamilies';

export type ThemeType = ThemeContext['themeType'];
/** The theme object: every color token, plus the responsive flags. */
export type {CpkTheme, ThemeParam} from '../utils/theme';
/** @deprecated The name of an earlier library. Use `CpkTheme`. It goes away in 2.0. */
export type DoobooTheme = ThemeContext['theme'];

export type CpkContext = {
  assetLoaded: boolean;
  snackbar: SnackbarContext;
  alertDialog: AlertDialogContext;
} & ThemeContext;

const [useCtx, Provider] = createCtx<CpkContext>();

export const DEFAULT_FONT_LOAD_TIMEOUT = 10000;

export class FontLoadTimeoutError extends Error {
  constructor(timeout: number) {
    super(`cpk-ui: fonts did not load within ${timeout} ms`);
    this.name = 'FontLoadTimeoutError';
  }
}

type FontProps = Pick<
  CpkProviderProps,
  'font' | 'onFontError' | 'fontLoadTimeout'
>;

function reportFontError(
  error: Error,
  onFontError: CpkProviderProps['onFontError'],
): void {
  if (onFontError) {
    onFontError(error);

    return;
  }

  if (__DEV__) {
    console.warn('cpk-ui: rendering with the platform fallback font.', error);
  }
}

/**
 * Loads the icon font and the optional text font, and decides when children
 * may mount: once the fonts load, or, falling back to the platform font, once
 * they fail or the wait passes `fontLoadTimeout`.
 */
function useBundledFonts({
  font,
  onFontError,
  fontLoadTimeout = DEFAULT_FONT_LOAD_TIMEOUT,
}: FontProps): {assetLoaded: boolean; fontSettled: boolean} {
  // Typography reads the families while children render, so they are set
  // during this render, before any child. The assignment is idempotent.
  setProviderFontFamilies(font?.families);

  const [loaded, fontError] = useFonts({
    cpk: require('../components/uis/Icon/cpk.ttf'),
    ...font?.files,
  });
  const assetLoaded = !!loaded;
  const [timedOut, setTimedOut] = useState(false);

  const onFontErrorRef = useRef(onFontError);
  // Updated after commit, and before the effects below in the same commit, so
  // a render React discards can never swap the callback that gets the error.
  useEffect(() => {
    onFontErrorRef.current = onFontError;
  }, [onFontError]);

  useEffect(() => {
    if (fontError) {
      reportFontError(fontError, onFontErrorRef.current);
    }
  }, [fontError]);

  useEffect(() => {
    if (
      assetLoaded ||
      fontError ||
      timedOut ||
      !Number.isFinite(fontLoadTimeout)
    ) {
      return;
    }

    const timer = setTimeout(
      () => {
        setTimedOut(true);
        reportFontError(
          new FontLoadTimeoutError(fontLoadTimeout),
          onFontErrorRef.current,
        );
      },
      Math.max(0, fontLoadTimeout),
    );

    return () => clearTimeout(timer);
  }, [assetLoaded, fontError, timedOut, fontLoadTimeout]);

  return {
    assetLoaded,
    fontSettled: assetLoaded || !!fontError || timedOut,
  };
}

function AppProvider({
  children,
  font,
  onFontError,
  fontLoadTimeout,
  snackbarConfig,
}: CpkProviderProps): ReactElement {
  const {assetLoaded, fontSettled} = useBundledFonts({
    font,
    onFontError,
    fontLoadTimeout,
  });

  const themeContext = useTheme();

  const snackbar = useRef<SnackbarContext>(
    undefined,
  ) as MutableRefObject<SnackbarContext>;

  const alertDialog = useRef<AlertDialogContext>(
    undefined,
  ) as MutableRefObject<AlertDialogContext>;

  // Read when a snackbar opens, so a new config does not change the context.
  // Updated in an insertion effect: after the commit is certain, and before
  // any layout or passive effect of a child, which may open a snackbar in
  // the commit that brings the new config.
  const snackbarDefaults = useRef(snackbarConfig);
  useInsertionEffect(() => {
    snackbarDefaults.current = snackbarConfig;
  }, [snackbarConfig]);

  // Stable for the life of the provider: `useCPK().snackbar` and
  // `.alertDialog` can go in dependency arrays, and the context value below
  // changes only with the theme or the font state.
  const snackbarContext = useMemo<SnackbarContext>(
    () => ({
      open: (snackbarOption): void => {
        snackbar.current?.open({
          ...snackbarDefaults.current,
          ...snackbarOption,
        });
      },
      close: (): void => {
        snackbar.current?.close();
      },
    }),
    [],
  );

  const alertDialogContext = useMemo<AlertDialogContext>(
    () => ({
      open: (alertDialogOptions): void => {
        alertDialog.current?.open(alertDialogOptions);
      },
      close: (): void => {
        alertDialog.current?.close();
      },
    }),
    [],
  );

  const context = useMemo(
    () => ({
      ...themeContext,
      assetLoaded,
      snackbar: snackbarContext,
      alertDialog: alertDialogContext,
    }),
    [alertDialogContext, assetLoaded, snackbarContext, themeContext],
  );

  return (
    <View
      style={css`
        flex: 1;
      `}
    >
      <Provider value={context}>
        {!fontSettled ? (
          <LoadingIndicator
            style={css`
              align-self: stretch;
              flex: 1;
              justify-content: center;
              background-color: ${themeContext.theme.bg.basic};
            `}
          />
        ) : (
          <>
            {children}
            <Snackbar ref={snackbar} />
            <AlertDialog ref={alertDialog} />
          </>
        )}
      </Provider>
    </View>
  );
}

export type CpkProviderProps = {
  /**
   * How the theme starts and what it is made of: `initialThemeType` to start
   * in one theme instead of following the system, `customTheme` to change
   * tokens, and `responsiveDesignMode` for mobile-first or desktop-first
   * `media` flags.
   */
  themeConfig?: Omit<ThemeProps, 'children'>;
  /**
   * Defaults for every `snackbar.open()` call, such as a `color`, a `timer`
   * or `styles`. An option passed to `open()` replaces the default of the
   * same name; `styles` is replaced as a whole, not merged part by part.
   */
  snackbarConfig?: SnackbarOptions;
  /** The application. It is mounted once the fonts have loaded or failed. */
  children: ReactElement;
  /**
   * The text font for Typography and the components built on it. Without it,
   * text uses the platform font. `pretendard` from `cpk-ui/fonts/pretendard`
   * is ready to pass; any `{files, families}` object works. The files are
   * loaded once, when the provider mounts.
   */
  font?: CpkFont;
  /**
   * Called when the fonts fail to load, or with a
   * `FontLoadTimeoutError` when they have not loaded within
   * `fontLoadTimeout`. Children then render with the platform fallback font.
   * Without it, development builds log a warning.
   */
  onFontError?: (error: Error) => void;
  /**
   * Milliseconds to wait for the fonts before rendering children with
   * the platform fallback font. Default `10000`; `Infinity` waits for the load
   * to settle.
   */
  fontLoadTimeout?: number;
};

function CpkWithThemeProvider(props: CpkProviderProps): ReactElement {
  const {themeConfig} = props;
  // Without initial metrics SafeAreaProvider renders nothing until the native
  // view reports insets. Seed it with the window metrics at the root; a parent
  // provider already supplies its own insets.
  const parentInsets = useContext(SafeAreaInsetsContext);

  return (
    <ThemeProvider {...themeConfig}>
      <SafeAreaProvider
        initialMetrics={parentInsets ? undefined : initialWindowMetrics}
      >
        <AppProvider {...props} />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

export {useCtx as useCPK, CpkWithThemeProvider as CpkProvider};
