import React from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
  StoryText,
} from '../../../../.storybook/story-ui';

import {Icon} from '../Icon/Icon';
import {Avatar} from './Avatar';
import ReviewerList from './Avatar.example';

const photo = require('../../../../assets/icon.png');

const meta = {
  title: 'Display/Avatar',
  component: Avatar,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A person, a team or a product as a small image. When the image is missing or fails to load, the avatar shows `fallback`, then the initials of `name`, then an icon, so a list of people never has a hole in it. Pass `name` (or `accessibilityLabel`) unless the name is already visible next to the avatar. With `onPress` the avatar is a button. To show a count or a status on its corner, wrap it in Badge.',
      },
      accessibility: [
        '- Without `onPress` an avatar that has a `name` or an `accessibilityLabel` has the `image` role and that name; the label wins over the name. An avatar with neither is hidden from assistive technology as decoration.',
        '- The picture and the initials are not announced on their own: the name of the avatar stands for both.',
        '- With `onPress` the avatar has the `button` role and the same name. Give it an `accessibilityLabel` that says what pressing does, such as "Open your profile".',
        '- On the web a pressable avatar with a name lays its button over the picture or the initials instead of around them, so the visible initials are not text of a button whose name does not contain them. Without a `name` and a label the button is named by the `fallback` it shows.',
        '- On the web a pressable avatar takes focus with Tab and is pressed with Enter or Space.',
        '- A pressable avatar under 44 points takes touches on 44 points without being drawn larger: `small` (32 points) reaches 6 points past each edge and `medium` (40 points) reaches 2. A numeric `width` or `height` in `style` or `styles.container` replaces the preset here too, so the target is measured from the size that is drawn. The target reaches into the space around the avatar, also where a parent view wraps it tightly. A parent that clips its overflow cuts that part off.',
        '- The avatar has no animation. A pressable avatar dims to 60% opacity while it is pressed.',
      ].join('\n'),
    },
  },
  args: {
    name: 'Ada Lovelace',
    size: 'medium',
    shape: 'circle',
  },
  argTypes: {
    size: {control: 'select', options: ['small', 'medium', 'large']},
    shape: {control: 'inline-radio', options: ['circle', 'rounded']},
  },
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A list of people. Each avatar shows the initials of its `name` because it
 * has no image, and the name is beside it, so the avatar adds nothing a
 * screen reader has to say twice.
 */
export const Usage: Story = {
  render: () => <ReviewerList />,
};

/** Change a control to see the avatar respond. */
export const Playground: Story = {};

/**
 * What the avatar shows as less is known: the image, the initials of the
 * name, a custom fallback, and the icon. A broken image falls back the same
 * way as a missing one.
 */
export const Fallbacks: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Image, initials, custom fallback, icon">
        <StoryRow>
          <Avatar name="Ada Lovelace" source={photo} />
          <Avatar name="Ada Lovelace" />
          <Avatar name="효찬" />
          <Avatar fallback={<Icon name="Buildings" size={20} />} name="Acme" />
          <Avatar />
        </StoryRow>
      </StorySection>
      <StorySection label="A broken image falls back to initials">
        <StoryRow>
          <Avatar
            name="Grace Hopper"
            // Undecodable on purpose, without a network request.
            source={{uri: 'data:image/png;base64,AAAA'}}
          />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * The three named sizes beside a numeric one, and the two shapes. Use
 * `circle` for a person and `rounded` for a team or a product.
 */
export const SizesAndShapes: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Sizes">
        <StoryRow>
          <Avatar name="Ada Lovelace" size="small" />
          <Avatar name="Ada Lovelace" size="medium" />
          <Avatar name="Ada Lovelace" size="large" />
          <Avatar name="Ada Lovelace" size={80} />
        </StoryRow>
      </StorySection>
      <StorySection label="Shapes">
        <StoryRow>
          <Avatar name="Ada Lovelace" size="large" />
          <Avatar name="Ada Lovelace" shape="rounded" size="large" />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * An avatar with `onPress`, for the entry to a profile or an account menu.
 * It is announced as a button with the label it is given.
 */
export const Pressable: Story = {
  render: () => (
    <StoryRow>
      <Avatar
        accessibilityLabel="Open your profile"
        name="Ada Lovelace"
        onPress={() => {}}
        source={photo}
      />
      <StoryText>Pressable avatars are announced as buttons.</StoryText>
    </StoryRow>
  ),
};

/**
 * A pressable avatar without an image. On the web the initials are drawn
 * under the button, not inside it, so the button is named by `name` alone.
 * Leave room around a `small` or `medium` one: its touch target is 44 points.
 */
export const PressableInitials: Story = {
  render: () => (
    <StoryRow>
      <Avatar name="Ada Lovelace" onPress={() => {}} size="small" />
      <Avatar name="Grace Hopper" onPress={() => {}} />
      <Avatar name="Alan Turing" onPress={() => {}} size="large" />
    </StoryRow>
  ),
};
