import {Colors, light} from './colors';
import {contrastRatio} from './contrast';

// Internal base theme type for cpk-ui components
export type CpkThemeBase = Colors & {
  isPortrait?: boolean;
  isDesktop?: boolean;
  isTablet?: boolean;
  isMobile?: boolean;
};

// Empty interface for module augmentation (like @emotion/react's Theme)
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface CpkTheme extends CpkThemeBase {}

type RecursivePartial<T> = {
  [P in keyof T]?: RecursivePartial<T[P]>;
};

export type CpkThemeParams = RecursivePartial<CpkThemeBase>;

export type ThemeObjParams = {
  bg: Partial<Colors['bg']>;
  role: Partial<Colors['role']>;
  text: Partial<Colors['text']>;
  button: Partial<Colors['button']>;
};

export interface ThemeParam {
  light?: Partial<ThemeObjParams & any>;
  dark?: Partial<ThemeObjParams & any>;
}

export const isEmptyObject = (param: object): boolean =>
  Object.keys(param).length === 0 && param.constructor === Object;

export const getTheme = (theme?: CpkTheme): CpkThemeBase => {
  return (
    theme === undefined || isEmptyObject(theme) ? light : theme
  ) as CpkThemeBase;
};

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
