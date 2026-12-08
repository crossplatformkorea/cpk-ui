import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryStack,
} from '../../../../.storybook/story-ui';

import {ProgressBar} from './ProgressBar';
import FileUpload from './ProgressBar.example';

const meta = {
  title: 'Feedback/ProgressBar',
  component: ProgressBar,
  decorators: [withThemeProvider],
  parameters: {
    docs: {
      description: {
        component:
          'How much of a task is done. Pass `value` from 0 to 1; leave it out while the amount of work is unknown and the bar sweeps a segment instead. Give `accessibilityLabel` the name of the task. Motion stops when the system asks to reduce it. Choose it when the work can report how far along it is, such as an upload, a download or a set of steps. Choose LoadingIndicator for a short wait of unknown length that needs less room than a bar, and Skeleton when you know the shape of the content that is coming.',
      },
      accessibility: [
        '- The bar has the `progressbar` role and is one element for assistive technology, named by `accessibilityLabel`. There is no fallback, so pass the name of the task.',
        '- With a `value` it reports the completed share as a whole number from 0 to 100.',
        '- Without a `value` it reports no number and is marked as busy (`accessibilityState.busy`, `aria-busy`).',
        '- When the system asks for reduced motion, a new `value` is shown at once, and the bar of unknown length is a still, dimmed bar in place of the moving segment.',
        '- It does not announce changes. Tell the user when the work is done, for example in the text next to the bar.',
      ].join('\n'),
    },
  },
  args: {
    value: 0.4,
    color: 'primary',
    height: 4,
    accessibilityLabel: 'Uploading photo',
  },
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.05}},
    height: {control: {type: 'range', min: 2, max: 16}},
    color: {
      control: 'select',
      options: ['primary', 'secondary', 'success', 'danger', 'warning', 'info'],
    },
  },
} satisfies Meta<typeof ProgressBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Keep the completed fraction in state and pass it as `value`. The bar
 * animates from the last value to the new one.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 360}}>
      <FileUpload />
    </View>
  ),
};

/** Change a control to see the bar respond. */
export const Playground: Story = {
  render: (args) => (
    <View style={{width: 320}}>
      <ProgressBar {...args} />
    </View>
  ),
};

function Upload() {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setValue((current) => (current >= 1 ? 0 : current + 0.1));
    }, 600);

    return () => clearInterval(timer);
  }, []);

  return <ProgressBar accessibilityLabel="Uploading photo" value={value} />;
}

/**
 * A bar that follows a value, a bar for work of unknown length, and the role
 * colors with a thicker bar. Leave `value` out until the work can report
 * how far along it is.
 */
export const States: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Progress that updates">
        <View style={{maxWidth: 360}}>
          <Upload />
        </View>
      </StorySection>
      <StorySection label="Unknown amount of work">
        <View style={{maxWidth: 360}}>
          <ProgressBar accessibilityLabel="Syncing" />
        </View>
      </StorySection>
      <StorySection label="Colors and thickness">
        <StoryStack style={{gap: 12, maxWidth: 360}}>
          <ProgressBar
            accessibilityLabel="Downloading"
            color="secondary"
            value={0.2}
          />
          <ProgressBar
            accessibilityLabel="Profile completed"
            color="success"
            value={0.4}
          />
          <ProgressBar
            accessibilityLabel="Storage used"
            color="warning"
            value={0.6}
          />
          <ProgressBar
            accessibilityLabel="Quota used"
            color="danger"
            value={0.8}
          />
          <ProgressBar
            accessibilityLabel="Upload finished"
            color="info"
            height={8}
            value={1}
          />
        </StoryStack>
      </StorySection>
    </StoryCanvas>
  ),
};
