import type {Meta, StoryObj} from '@storybook/react';
import {Typography} from './Typography';
import ArticleIntro from './Typography.example';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {ScrollView, View} from 'react-native';
import type {ThemeParam} from '../../../utils/theme';

const customTypographyTheme: ThemeParam = {
  light: {text: {basic: '#0057B8'}},
  dark: {text: {basic: '#8AB8FF'}},
};

const meta = {
  title: 'Foundations/Typography',
  component: Typography.Title,
  parameters: {
    docs: {
      description: {
        component:
          'Text in the sizes the library uses: `Title`, `Heading1` to `Heading5` and `Body1` to `Body4`. Each variant is a React Native `Text` with a set size, line height and weight and the text color of the theme, and it takes every `Text` prop. `$fontWeight` changes the weight: `normal`, `bold` or `thin`. Use a variant in place of `Text` so that type stays consistent and follows the theme and the configured font, and add local `style` overrides on top of it. `TypographyInverted` has the same variants in the contrast color, for text on a filled surface.',
      },
      accessibility: [
        '- Every variant renders a React Native `Text`, so it is read as text and passes on any `Text` prop, such as `accessibilityLabel` or `numberOfLines`.',
        '- A heading variant sets the size and the weight only. It has no heading role: pass `accessibilityRole="header"` to the text that titles a screen or a section.',
        '- Text scales with the system font size. Typography sets no `maxFontSizeMultiplier`, so pass one where a layout cannot grow.',
        '- The line height of each variant is about 1.4 times its font size, from 36 on 50.4 for `Title` to 12 on 16.4 for `Body4`.',
        '- The color is `theme.text.basic`, and `theme.text.contrast` for `TypographyInverted`. Contrast against a background you set yourself is yours to check.',
        '- On iOS, Korean text breaks between words, not inside them.',
      ].join('\n'),
    },
  },
  argTypes: {},
  decorators: [
    (Story, context) =>
      withThemeProvider(
        Story,
        context,
        context.parameters.customTheme as ThemeParam | undefined,
      ),
  ],
} satisfies Meta<typeof Typography.Title>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A heading, a caption and a paragraph from three variants. The heading takes
 * `accessibilityRole="header"` because a variant sets the look only.
 */
export const Usage: Story = {
  render: () => <ArticleIntro />,
};

/**
 * Every variant from `Title` to `Body4`, in the size, weight and line height
 * it sets. Use it to pick the variant for a piece of text.
 */
export const AllTypography: Story = {
  render: (args) => (
    <ScrollView contentContainerStyle={{padding: 16}}>
      {Object.entries(Typography).map(([key, Component]) => (
        <View key={key} style={{marginBottom: 16}}>
          <Component {...args}>
            {key} {args.children}
          </Component>
        </View>
      ))}
    </ScrollView>
  ),
  args: {
    children: 'Build once. Ship everywhere.',
  },
};

/**
 * The three weights of `$fontWeight` on body text, and a heading made
 * regular. With a font from `CpkProvider` each weight is its own file, so
 * pass the prop where you would have written `fontWeight` in `style`.
 */
export const Weights: Story = {
  render: () => (
    <View style={{gap: 8}}>
      <Typography.Body1 $fontWeight="thin">Thin body text</Typography.Body1>
      <Typography.Body1>Body text as it is</Typography.Body1>
      <Typography.Body1 $fontWeight="bold">Bold body text</Typography.Body1>
      <Typography.Heading3 $fontWeight="normal">
        A heading at the regular weight
      </Typography.Heading3>
    </View>
  ),
};

/**
 * A title under a custom theme. The color comes from `theme.text.basic`, so a
 * theme recolors every variant without a `style` on each text.
 */
export const CustomTitle: Story = {
  args: {
    children: 'Theme-aware title',
  },
  parameters: {customTheme: customTypographyTheme},
};

/**
 * Korean body text in a narrow column. On iOS a line breaks between words,
 * not inside one.
 */
export const KoreanWrapping: Story = {
  render: (args) => (
    <View style={{padding: 16, width: 220}}>
      <Typography.Body2 {...args} />
    </View>
  ),
  args: {
    children:
      '복구 기간 동안 삭제한 내역을 열어 다시 복원할 수 있어요. 가계부가 없거나 더 이상 접근할 수 없습니다.',
  },
};
