import {type Colors, light} from './colors';
import {contrastRatio} from './contrast';

// Internal base theme type for cpk-ui components
export type CpkThemeBase = Colors & {
  /** Whether the window is at least as tall as it is wide. */
  isPortrait?: boolean;
  /** The desktop size class of the window; see the responsive layout guide. */
  isDesktop?: boolean;
  /** The tablet size class of the window. */
  isTablet?: boolean;
  /** The phone size class of the window. */
  isMobile?: boolean;
};

// Empty interface for module augmentation (like @emotion/react's Theme)
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface CpkTheme extends CpkThemeBase {}

type RecursivePartial<T> = {
  [P in keyof T]?: RecursivePartial<T[P]>;
};

export type CpkThemeParams = RecursivePartial<CpkThemeBase>;

/**
 * The color tokens an application changes for one theme. Every group and
 * every token is optional; one left out keeps its default.
 */
export type ThemeObjParams = {
  /** Surfaces. */
  bg?: Partial<Colors['bg']>;
  /** Colors with a meaning: primary, danger, the border. */
  role?: Partial<Colors['role']>;
  /** Text. */
  text?: Partial<Colors['text']>;
  /** The fill and the text color of each button color. */
  button?: {
    [Name in keyof Colors['button']]?: Partial<Colors['button'][Name]>;
  };
};

/** The tokens `customTheme` changes, for the light and for the dark theme. */
export interface ThemeParam {
  /** Tokens to change in the light theme. */
  light?: ThemeObjParams;
  /** Tokens to change in the dark theme. */
  dark?: ThemeObjParams;
}

export const isEmptyObject = (param: object): boolean =>
  Object.keys(param).length === 0 && param.constructor === Object;

/**
 * The theme a styled component draws with: the one its provider supplies, or
 * the light theme when there is no provider above it. Without a provider
 * kstyled passes its own default theme, which has none of these tokens.
 */
export const getTheme = (theme?: object): CpkThemeBase =>
  theme && 'role' in theme ? (theme as CpkThemeBase) : light;

type ButtonColorName = keyof Colors['button'];

// Below this a color is hard to make out against the page: WCAG's minimum
// for large text and for the parts of a control.
const MIN_ON_PAGE_CONTRAST = 3;

/**
 * The color of a button color name where it is drawn on the page instead of
 * filled: the text and border of outlined and text variants, a selected tab.
 *
 * That is the fill itself while it can be made out against the page. A fill
 * that only works under its own text color, such as the light theme's
 * success green and warning yellow, gives way to the `role` color of the same
 * name, which is the shade meant for the page.
 */
export function onSurfaceColor(
  theme: Pick<Colors, 'bg' | 'role' | 'button'>,
  color: ButtonColorName,
): string {
  const fill = theme.button[color].bg;
  const roles: Partial<Record<ButtonColorName, string>> = theme.role;
  const role = roles[color];
  const contrast = contrastRatio(fill, theme.bg.basic);

  return role && contrast !== null && contrast < MIN_ON_PAGE_CONTRAST
    ? role
    : fill;
}
