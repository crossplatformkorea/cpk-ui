import type {FontSource} from 'expo-font';

export type FontFamilyOptions = {
  /**
   * The family name for regular text, and for any weight without a name of
   * its own.
   */
  normal: string;
  /** The family name for thin text. Without it, thin text uses `normal`. */
  thin?: string;
  /** The family name for bold text. Without it, bold text uses `normal`. */
  bold?: string;
};

export type FontFamilyConfig = {
  /**
   * The families of `Typography.Title` and of `Typography.Heading1` to
   * `Heading5`.
   */
  heading?: FontFamilyOptions;
  /**
   * The families of `Typography.Body1` to `Body4`, and of every `Text` and
   * `TextInput` once `setFontFamily` has run.
   */
  body?: FontFamilyOptions;
};

/**
 * A text font for `CpkProvider`: the files to load, keyed by the family name
 * each one registers, and which of those names to use for each weight.
 */
export type CpkFont = {
  /**
   * The font files `CpkProvider` loads before it renders its children. Each
   * key is the family name its file registers under, and the value is the
   * file, usually a `require()` of an asset.
   */
  files: Record<string, FontSource>;
  /**
   * Which of the names in `files` text uses at each weight: `normal`, and
   * optionally `thin` and `bold`. A weight left out falls back to `normal`.
   */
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
