import React, {useEffect, useState} from 'react';
import {Platform, View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';
import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StorySection,
  StoryStack,
} from '../../../../.storybook/story-ui';
import type {EditTextProps} from './EditText';
import {EditText} from './EditText';
import SignUpForm from './EditText.example';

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
  'A text field with a label, an error message and a character counter, for a single line, a password or several lines. Keep `value` in state and update it in `onChangeText`; without a `value` the field stays empty. Use it for text the user types. When the answer is one of a known list, use Select; for a number in a range, use Slider.';

const meta = {
  title: 'Inputs/EditText',
  component: EditText,
  parameters: {
    docs: {
      description: {
        component: EDITTEXT_DOCS,
      },
      accessibility: [
        '- The input is a React Native `TextInput` and keeps the text field role of the platform. The component sets no role of its own.',
        '- Its name is the `accessibilityLabel`, then the `label` when that is a string, then the `placeholder`. A field with a function `label` and no placeholder has no name; give it an `accessibilityLabel`.',
        '- With `editable={false}` the input, and a string label, are marked disabled on the web.',
        '- With `required` the input reports that it is required: the word "Required" in the accessibility hint on native, and `aria-required` on the web. The asterisk itself is an icon without a name. Pass `labels` to say "Required" and "Invalid" in the language of the screen.',
        '- While `error` is set the input reports that it is invalid: the word "Invalid" in the accessibility hint on native, and `aria-invalid` on the web.',
        '- A string `error` is put into a polite live region that is there before the message, so Android and the web announce it when it appears. iOS has no live regions, so there the message is announced directly. An `error` drawn by a function stays outside the region: announce that one yourself.',
        '- The two hint words are English. Pass `accessibilityHint` in `textInputProps` to replace the hint with your own words.',
        '- Pressing anywhere inside the underline or the box focuses the input, whatever kind of ref the field is given. That view is not a separate stop for a screen reader. Pressing the label does not focus the input.',
        '- On the web the browser focus outline is removed. Focus shows as the label and the border changing from the resting color to the focused color.',
        '- The press target is the area inside the underline or the box. It is about 47 points tall at the `medium` size and 52 when boxed. At `small` it is about 40 points, and 44 when boxed.',
      ].join('\n'),
    },
  },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 14, 16, 18, 20],
    },
    required: {type: 'boolean'},
    label: {type: 'string'},
    error: {type: 'string'},
    value: {type: 'string'},
    multiline: {type: 'boolean'},
    placeholder: {type: 'string'},
    placeholderColor: {type: 'string'},
    editable: {type: 'boolean'},
    secureTextEntry: {type: 'boolean'},
    numberOfLines: {type: 'number'},
    maxLength: {type: 'number'},
    hideCounter: {type: 'boolean'},
    direction: {
      control: 'select',
      options: ['row', 'column'],
    },
    decoration: {
      control: 'select',
      options: ['underline', 'boxed'],
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof EditText>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A sign-up form. Each field keeps its text in state, and the password shows
 * an error until it is long enough.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 420}}>
      <SignUpForm />
    </View>
  ),
};

/** Change a control to see the field respond. Type in it to edit the value. */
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

/**
 * The field as it is required, in error and read-only, and then underlined,
 * as a password and as a multiline field with a counter.
 */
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

/**
 * The label before the field, on one line, for a compact form. The field
 * takes the width the label leaves, so give `styles.labelContainer` a width
 * to line several fields up.
 */
export const LabelBeside: Story = {
  render: () => (
    <StoryStack style={{maxWidth: 520}}>
      <InteractiveEditText
        decoration="boxed"
        direction="row"
        label="Name"
        placeholder="Ada Lovelace"
        styles={{labelContainer: {width: 64}}}
      />
      <InteractiveEditText
        decoration="boxed"
        direction="row"
        label="Email"
        placeholder="you@example.com"
        required
        styles={{labelContainer: {width: 64}}}
      />
    </StoryStack>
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
