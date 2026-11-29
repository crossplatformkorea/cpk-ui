import React, {useEffect, useState} from 'react';
import {Platform} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryStack,
} from '../../../../.storybook/story-ui';
import type {EditTextProps} from './EditText';
import {EditText} from './EditText';

function InteractiveEditText(props: EditTextProps) {
  const [value, setValue] = useState(props.value ?? '');

  useEffect(() => setValue(props.value ?? ''), [props.value]);

  return (
    <EditText
      {...props}
      onChangeText={(nextValue) => {
        setValue(nextValue);
        props.onChangeText?.(nextValue);
      }}
      value={value}
    />
  );
}

const EDITTEXT_DOCS =
  'A labeled text field for single-line, password, and multiline input. Keep validation messages specific, reserve the required marker for fields that block submission, and use a controlled value in product forms.';

const meta = {
  title: 'Inputs/EditText',
  component: EditText,
  parameters: {
    docs: {
      description: {
        component: EDITTEXT_DOCS,
      },
    },
  },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 14, 16, 18, 20],
      description:
        'Input size: "small" (14px), "medium" (16px), "large" (18px), or custom number in pixels',
    },
    required: {type: 'boolean', description: 'Shows required indicator'},
    label: {type: 'string', description: 'Label text for the input'},
    error: {type: 'string', description: 'Error message to display'},
    value: {type: 'string', description: 'Current input value'},
    multiline: {type: 'boolean', description: 'Enables multiline input'},
    placeholder: {type: 'string', description: 'Placeholder text'},
    placeholderColor: {type: 'string', description: 'Custom placeholder color'},
    editable: {type: 'boolean', description: 'Controls if input is editable'},
    secureTextEntry: {
      type: 'boolean',
      description: 'Hides text for password input',
    },
    numberOfLines: {
      type: 'number',
      description: 'Number of lines for multiline input',
    },
    maxLength: {type: 'number', description: 'Maximum character length'},
    hideCounter: {type: 'boolean', description: 'Hides character counter'},
    direction: {
      control: 'select',
      options: ['row', 'column'],
      description: 'Layout direction of label and input',
    },
    decoration: {
      control: 'select',
      options: ['underline', 'boxed'],
      description: 'Visual style of the input',
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof EditText>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Basic: Story = {
  render: (args) => <InteractiveEditText {...args} />,
  args: {
    size: 'medium',
    onChangeText: () => {},
    direction: 'column',
    decoration: 'boxed',
    placeholder: 'Enter a release name',
    editable: true,
  },
};

export const StateMatrix: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Validation and availability">
        <StoryStack style={{maxWidth: 520}}>
          <InteractiveEditText
            decoration="boxed"
            label="Project name"
            placeholder="cpk-ui"
            required
          />
          <EditText
            decoration="boxed"
            error="Use at least 8 characters"
            label="Access key"
            value="short"
          />
          <EditText
            decoration="boxed"
            editable={false}
            label="Workspace"
            value="crossplatformkorea"
          />
        </StoryStack>
      </StorySection>
      <StorySection label="Decorations and content">
        <StoryStack style={{maxWidth: 520}}>
          <InteractiveEditText
            label="Package scope"
            placeholder="@crossplatformkorea"
          />
          <InteractiveEditText
            decoration="boxed"
            label="Password"
            secureTextEntry
            value="release-candidate"
          />
          <InteractiveEditText
            decoration="boxed"
            hideCounter={false}
            label="Release notes"
            maxLength={120}
            multiline
            numberOfLines={3}
            placeholder="Summarize the changes"
          />
        </StoryStack>
      </StorySection>
    </StoryCanvas>
  ),
};

export const WrappingPlaceholder: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A wrapping placeholder must keep every line inside the native line box. Narrow the canvas or increase system font size; the second line must not clip.',
      },
    },
  },
  render: () => (
    <StoryCanvas>
      <StorySection label="Underline and boxed wrapping placeholders">
        <StoryStack style={{maxWidth: 220}}>
          <InteractiveEditText
            decoration="underline"
            label="Email"
            placeholder="hello@gmail.com"
            size="medium"
          />
          <InteractiveEditText
            decoration="boxed"
            label="Email"
            placeholder="We sent a code to hello@gmail.com."
            size="medium"
          />
        </StoryStack>
      </StorySection>
    </StoryCanvas>
  ),
};

export const AccessibleEmail: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Focus the email field with VoiceOver, TalkBack, or a keyboard. The editable field must remain discoverable; tapping its surrounding border still focuses it.',
      },
    },
  },
  render: (args) => <InteractiveEditText {...args} />,
  args: {
    testID: 'email-input',
    label: 'Email',
    accessibilityLabel: 'Email address',
    decoration: 'boxed',
    placeholder: 'you@example.com',
    textInputProps: {keyboardType: 'email-address', autoCorrect: false},
  },
};

export const CaretAndSelection: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Focus each field in light and dark mode, then long-press to select a word. The caret and selection handles must be clearly visible; on Android the selection highlight stays translucent so the selected text remains readable. The last field overrides every colour through textInputProps.',
      },
    },
  },
  render: () => (
    <StoryCanvas>
      <StorySection label="Default, focused colour, and caller override">
        <StoryStack>
          <InteractiveEditText
            label="Default caret"
            testID="caret-default-input"
            value="Select a word in this sentence"
          />
          <InteractiveEditText
            colors={{focused: '#307EF1'}}
            decoration="boxed"
            label="Focused colour"
            testID="caret-focused-input"
            value="The caret follows colors.focused"
          />
          <InteractiveEditText
            decoration="boxed"
            label="textInputProps override"
            testID="caret-override-input"
            textInputProps={{
              cursorColor: '#F84444',
              // iOS draws the caret in this colour, so it stays opaque there;
              // Android draws the highlight with it.
              selectionColor:
                Platform.OS === 'ios' ? '#F84444' : 'rgba(248, 68, 68, 0.3)',
              selectionHandleColor: '#F84444',
            }}
            value="Caller colours win"
          />
        </StoryStack>
      </StorySection>
    </StoryCanvas>
  ),
};
