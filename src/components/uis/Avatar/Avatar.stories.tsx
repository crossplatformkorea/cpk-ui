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

// eslint-disable-next-line @typescript-eslint/no-require-imports
const photo = require('../../../../assets/icon.png');

const meta = {
  title: 'Display/Avatar',
  component: Avatar,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'A person or entity as an image. When the image is missing or fails to load, the avatar shows the initials of `name`, and an icon when there is no name. Pass `name` (or `accessibilityLabel`) unless the name is already visible next to the avatar.',
      },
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

export const Playground: Story = {};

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
