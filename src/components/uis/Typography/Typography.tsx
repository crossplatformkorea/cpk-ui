import React, {type ComponentProps, type ReactElement, useMemo} from 'react';
import {Text, TextInput, Platform, StyleSheet} from 'react-native';
import type {StyleProp} from 'react-native';
import {type CpkTheme, isEmptyObject} from '../../../utils/theme';
import {light} from '../../../utils/colors';
import {type TextStyle} from 'react-native';
import {styled, css} from 'kstyled';
import {
  configureFontFamilies,
  getFontFamilies,
  type FontFamilyConfig,
} from './fontFamilies';

export {getFontFamilies};
export type {CpkFont} from './fontFamilies';

/** The weights a `Typography` component can be drawn in. */
export type TypographyWeight = 'normal' | 'bold' | 'thin';

const createBaseText = (
  colorResolver: (theme: CpkTheme) => string,
  fallbackColor: string,
  isHeading: boolean,
) => styled(Text)<{theme?: CpkTheme; $fontWeight?: TypographyWeight}>`
  font-family: ${({$fontWeight}) => {
    const {
      normal,
      thin = normal,
      bold = normal,
    } = getFontFamilies(isHeading) ?? {};
    switch ($fontWeight) {
      case 'bold':
        return bold;
      case 'thin':
        return thin;
      default:
        return normal;
    }
  }};
  color: ${({theme}) => {
    if (!theme || isEmptyObject(theme)) {
      return fallbackColor;
    }
    return colorResolver(theme);
  }};
`;

type TextComponentType = ReturnType<typeof createBaseText>;

/**
 * The props of every `Typography` component: those of React Native's `Text`,
 * `ref` included, and `$fontWeight`. The component sets the size, the line
 * height, the weight and the color; `style` is applied after them.
 */
export type TypographyProps = ComponentProps<typeof Text> & {
  /**
   * The weight of the text: `normal`, `bold` or `thin`. Without it a title
   * and a heading are bold and body text is normal. With a font from
   * `CpkProvider` or `setFontFamily` it picks the file of that weight, which
   * a `fontWeight` in `style` cannot do: on Android a font file has one
   * weight, and the system only thickens it. A font that names no file for
   * the weight is drawn with its `normal` file. With the platform font it
   * sets the `fontWeight` of the text.
   */
  $fontWeight?: TypographyWeight;
};

const PLATFORM_FONT_WEIGHTS = {
  normal: 'normal',
  bold: 'bold',
  thin: '100',
} as const;

const createTextComponent = ({
  BaseText,
  fontSize,
  lineHeight,
  fontWeight,
  isHeading,
}: {
  BaseText: TextComponentType;
  fontSize: number;
  lineHeight: number;
  fontWeight?: TypographyWeight;
  isHeading: boolean;
}) =>
  React.memo(({style, children, $fontWeight, ...props}: TypographyProps) => {
    const fontFamilies = getFontFamilies(isHeading);
    // The weight the caller asks for, else the one of this component.
    const weight = $fontWeight ?? fontWeight;
    // A font file carries its weight in its family name, which the styled
    // text picks from `$fontWeight`. The platform font has no such name, so
    // it needs the weight as a style.
    const platformFontWeight =
      fontFamilies || !weight ? undefined : PLATFORM_FONT_WEIGHTS[weight];

    // Memoize style calculation
    const textStyle = useMemo(
      () => [
        css`
          font-size: ${fontSize}px;
          line-height: ${lineHeight}px;
        `,
        platformFontWeight
          ? {includeFontPadding: false, fontWeight: platformFontWeight}
          : {includeFontPadding: false},
        style,
      ],
      [style, platformFontWeight],
    );

    return (
      <BaseText
        // React Native's iOS default breaks Hangul between any two syllables
        // ("있어 / 요"); native labels keep Korean words whole.
        lineBreakStrategyIOS="hangul-word"
        {...props}
        $fontWeight={weight}
        style={textStyle}
      >
        {children}
      </BaseText>
    );
  });

const StandardHeadingBaseText = createBaseText(
  (theme) => theme.text.basic,
  'gray',
  true,
);
const StandardBodyBaseText = createBaseText(
  (theme) => theme.text.basic,
  'gray',
  false,
);
const InvertedHeadingBaseText = createBaseText(
  (theme) => theme.text.contrast,
  light.text.contrast,
  true,
);
const InvertedBodyBaseText = createBaseText(
  (theme) => theme.text.contrast,
  light.text.contrast,
  false,
);

const Title = createTextComponent({
  BaseText: StandardHeadingBaseText,
  fontSize: 36,
  lineHeight: 50.4,
  fontWeight: 'bold',
  isHeading: true,
});

const Heading1 = createTextComponent({
  BaseText: StandardHeadingBaseText,
  fontSize: 28,
  lineHeight: 39.2,
  fontWeight: 'bold',
  isHeading: true,
});

const Heading2 = createTextComponent({
  BaseText: StandardHeadingBaseText,
  fontSize: 26,
  lineHeight: 36.4,
  fontWeight: 'bold',
  isHeading: true,
});

const Heading3 = createTextComponent({
  BaseText: StandardHeadingBaseText,
  fontSize: 24,
  lineHeight: 33.6,
  fontWeight: 'bold',
  isHeading: true,
});

const Heading4 = createTextComponent({
  BaseText: StandardHeadingBaseText,
  fontSize: 22,
  lineHeight: 30.8,
  fontWeight: 'bold',
  isHeading: true,
});

const Heading5 = createTextComponent({
  BaseText: StandardHeadingBaseText,
  fontSize: 20,
  lineHeight: 28,
  fontWeight: 'bold',
  isHeading: true,
});

const Body1 = createTextComponent({
  BaseText: StandardBodyBaseText,
  fontSize: 18,
  lineHeight: 25.2,
  isHeading: false,
});

const Body2 = createTextComponent({
  BaseText: StandardBodyBaseText,
  fontSize: 16,
  lineHeight: 22.4,
  isHeading: false,
});

const Body3 = createTextComponent({
  BaseText: StandardBodyBaseText,
  fontSize: 14,
  lineHeight: 19.6,
  isHeading: false,
});

const Body4 = createTextComponent({
  BaseText: StandardBodyBaseText,
  fontSize: 12,
  lineHeight: 16.4,
  isHeading: false,
});

const InvertedTitle = createTextComponent({
  BaseText: InvertedHeadingBaseText,
  fontSize: 36,
  lineHeight: 50.4,
  fontWeight: 'bold',
  isHeading: true,
});

const InvertedHeading1 = createTextComponent({
  BaseText: InvertedHeadingBaseText,
  fontSize: 28,
  lineHeight: 39.2,
  fontWeight: 'bold',
  isHeading: true,
});

const InvertedHeading2 = createTextComponent({
  BaseText: InvertedHeadingBaseText,
  fontSize: 26,
  lineHeight: 36.4,
  fontWeight: 'bold',
  isHeading: true,
});

const InvertedHeading3 = createTextComponent({
  BaseText: InvertedHeadingBaseText,
  fontSize: 24,
  lineHeight: 33.6,
  fontWeight: 'bold',
  isHeading: true,
});

const InvertedHeading4 = createTextComponent({
  BaseText: InvertedHeadingBaseText,
  fontSize: 22,
  lineHeight: 30.8,
  fontWeight: 'bold',
  isHeading: true,
});

const InvertedHeading5 = createTextComponent({
  BaseText: InvertedHeadingBaseText,
  fontSize: 20,
  lineHeight: 28,
  fontWeight: 'bold',
  isHeading: true,
});

const InvertedBody1 = createTextComponent({
  BaseText: InvertedBodyBaseText,
  fontSize: 18,
  lineHeight: 25.2,
  isHeading: false,
});

const InvertedBody2 = createTextComponent({
  BaseText: InvertedBodyBaseText,
  fontSize: 16,
  lineHeight: 22.4,
  isHeading: false,
});

const InvertedBody3 = createTextComponent({
  BaseText: InvertedBodyBaseText,
  fontSize: 14,
  lineHeight: 19.6,
  isHeading: false,
});

const InvertedBody4 = createTextComponent({
  BaseText: InvertedBodyBaseText,
  fontSize: 12,
  lineHeight: 16.4,
  isHeading: false,
});

export const Typography = {
  Title,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Body1,
  Body2,
  Body3,
  Body4,
};

export const TypographyInverted = {
  Title: InvertedTitle,
  Heading1: InvertedHeading1,
  Heading2: InvertedHeading2,
  Heading3: InvertedHeading3,
  Heading4: InvertedHeading4,
  Heading5: InvertedHeading5,
  Body1: InvertedBody1,
  Body2: InvertedBody2,
  Body3: InvertedBody3,
  Body4: InvertedBody4,
};

/** A component whose `render` function, the one React calls, can be replaced. */
type PatchableComponent = {
  render: (
    this: unknown,
    ...args: unknown[]
  ) => ReactElement<{style?: StyleProp<TextStyle>}>;
};

export const setFontFamily = (fontFamilies: FontFamilyConfig): void => {
  configureFontFamilies(fontFamilies);

  // Memoize font family getter function
  const getFontFamily = (
    fontWeight: TextStyle['fontWeight'],
    userFontFamily: string | undefined,
    isHeading: boolean,
  ): string | undefined => {
    // If user explicitly set fontFamily, use it (override)
    if (userFontFamily) {
      return userFontFamily;
    }

    const fontFamilies = getFontFamilies(isHeading);
    if (!fontFamilies) {
      // No font configured: leave the platform font in place.
      return undefined;
    }

    const {normal, thin = normal, bold = normal} = fontFamilies;

    switch (fontWeight) {
      case 'bold':
      case '700':
        return bold;
      case '100':
      case '200':
      case '300':
        return thin;
      default:
        return normal;
    }
  };

  const applyFontFamily = (Component: typeof Text | typeof TextInput) => {
    // The public types of Text and TextInput do not declare `render`.
    const patchable = Component as typeof Component & PatchableComponent;
    const oldRender = patchable.render;

    patchable.render = function (this: unknown, ...args: unknown[]) {
      const origin = oldRender.call(this, ...args);

      // Nested web Text is a bare DOM element whose style is already resolved; an array would crash react-dom.
      if (Platform.OS === 'web' && typeof origin?.type === 'string') {
        return origin;
      }

      // Flatten styles using React Native's StyleSheet.flatten
      const flatStyle = StyleSheet.flatten(origin.props.style) ?? {};

      const fontWeight = flatStyle?.fontWeight;
      const userFontFamily = flatStyle?.fontFamily;

      // Default to body fonts for direct Text/TextInput usage
      // Heading fonts are applied via Typography components
      const isHeading = false;

      const updatedStyle = [
        {
          fontFamily: getFontFamily(fontWeight, userFontFamily, isHeading),
          includeFontPadding: false,
        },
        origin.props.style,
      ];

      return React.cloneElement(origin, {
        style: updatedStyle,
      });
    };
  };

  applyFontFamily(Text);
  applyFontFamily(TextInput);
};
