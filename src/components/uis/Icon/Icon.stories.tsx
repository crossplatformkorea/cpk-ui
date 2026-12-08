import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {Icon, iconList} from './Icon';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
} from '../../../../.storybook/story-ui';
import {Typography} from '../Typography/Typography';
import type {IconName} from './Icon';
import DeliveryStatus from './Icon.example';

const commonIcons: IconName[] = [
  'MagnifyingGlass',
  'Bell',
  'Gear',
  'Plus',
  'Check',
  'X',
  'ArrowLeft',
  'ArrowRight',
  'Heart',
  'Warning',
  'Info',
  'Trash',
];

const meta = {
  title: 'Display/Icon',
  component: Icon,
  parameters: {
    docs: {
      description: {
        component:
          'One glyph from the icon font of the library, chosen by `name`. `iconList` holds every name; a name that ends in `Fill` is the filled drawing of the same icon. The glyph is drawn in the basic text color of the theme unless you pass a `color`. An icon is a picture, not a control: for an icon the user can press, use IconButton, which adds the press target and the accessible name.',
      },
      accessibility: [
        '- The icon is a text glyph from a private-use code point. Without an `accessibilityLabel` it has no role and no accessible name.',
        '- With an `accessibilityLabel` the icon has the `image` role and that name. Give one to an icon that carries a meaning alone, such as a status mark in a table.',
        '- Leave the label out when visible text beside the icon says the same thing, or when the icon is inside a labeled control such as IconButton or a Button with a `startElement`.',
        '- The glyph does not grow with the system font size. Set `size` yourself where the text around it scales.',
        '- The default color is the basic text color of the theme. When you pass a `color`, check its contrast against the surface behind it.',
      ].join('\n'),
    },
  },
  args: {
    name: 'MagnifyingGlass',
    size: 'medium',
  },
  argTypes: {
    name: {
      control: 'select',
      options: iconList,
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 24, 32, 48],
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof Icon>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Icons beside the text they illustrate. The colors come from the theme, so
 * they follow the light and the dark mode.
 */
export const Usage: Story = {
  render: () => <DeliveryStatus />,
};

/** Change a control to see the icon respond. */
export const Basic: Story = {
  args: {},
};

/**
 * An icon that carries a meaning with no text beside it. The
 * `accessibilityLabel` makes it an image with that name, so a screen reader
 * says "Verified" where a sighted user sees the mark.
 */
export const Labeled: Story = {
  args: {
    accessibilityLabel: 'Verified',
    name: 'SealCheckFill',
  },
};

/**
 * A dozen icons that most applications need, with their names, and the three
 * named sizes beside a numeric one.
 */
export const CommonIcons: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StorySection label="Common actions">
        <StoryRow style={{alignItems: 'flex-start'}}>
          {commonIcons.map((name) => (
            <View key={name} style={{alignItems: 'center', gap: 6, width: 92}}>
              <Icon name={name} size="large" />
              <Typography.Body4 style={{textAlign: 'center'}}>
                {name}
              </Typography.Body4>
            </View>
          ))}
        </StoryRow>
      </StorySection>
      <StorySection label="Sizes">
        <StoryRow>
          <Icon name="Star" size="small" />
          <Icon name="Star" size="medium" />
          <Icon name="Star" size="large" />
          <Icon name="Star" size={48} />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};
