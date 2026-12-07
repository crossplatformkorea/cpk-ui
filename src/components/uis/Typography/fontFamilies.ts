import type {FontSource} from 'expo-font';

export type FontFamilyOptions = {
  normal: string;
  thin?: string;
  bold?: string;
};

export type FontFamilyConfig = {
  heading?: FontFamilyOptions;
  body?: FontFamilyOptions;
};

/**
 * A text font for `CpkProvider`: the files to load, keyed by the family name
 * each one registers, and which of those names to use for each weight.
 */
export type CpkFont = {
  files: Record<string, FontSource>;
  families: FontFamilyOptions;
};

// The font given to CpkProvider. Without one, text uses the platform font.
let providerFontFamilies: FontFamilyOptions | undefined;
// Families set through setFontFamily. They take precedence, per weight.
const configuredFontFamilies: FontFamilyConfig = {};

export const setProviderFontFamilies = (
  fontFamilies: FontFamilyOptions | undefined,
): void => {
  providerFontFamilies = fontFamilies;
};

export const configureFontFamilies = (fontFamilies: FontFamilyConfig): void => {
  if (fontFamilies.heading) {
    configuredFontFamilies.heading = {
      ...configuredFontFamilies.heading,
      ...fontFamilies.heading,
    };
  }

  if (fontFamilies.body) {
    configuredFontFamilies.body = {
      ...configuredFontFamilies.body,
      ...fontFamilies.body,
    };
  }
};

/**
 * The families in use for headings or body text: the font given to
 * CpkProvider, overridden per weight by setFontFamily. `undefined` means the
 * platform font.
 */
export const getFontFamilies = (
  isHeading: boolean,
): FontFamilyOptions | undefined => {
  const configured = isHeading
    ? configuredFontFamilies.heading
    : configuredFontFamilies.body;

  if (!configured) {
    return providerFontFamilies;
  }

  return providerFontFamilies
    ? {...providerFontFamilies, ...configured}
    : configured;
};
