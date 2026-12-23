import {useEffect, useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryGrid,
  StoryHeader,
  StorySection,
  StorySpecimen,
  StoryStack,
  StoryText,
} from '../../../../.storybook/story-ui';
import {TimePicker, type TimePickerProps} from './TimePicker';
import ReminderTime from './TimePicker.example';

const EVENING = new Date(2026, 10, 2, 21, 5);

const meta = {
  title: 'Inputs/TimePicker',
  component: TimePicker,
  parameters: {
    docs: {
      description: {
        component:
          'Hour and minute fields for typing a time of day, written the way the given locale does: its hour cycle, separator, segment order and day period words come from `Intl.DateTimeFormat` for the `locale` you pass. Typing commits every digit that forms a valid time, and the date part of the value is kept. It edits hours and minutes only and draws no label, so put the text that says what the time is for beside it, and use Calendar for the day.',
      },
      accessibility: [
        '- The hour and the minute are two text fields named by `labels.hour` and `labels.minute`. Without `labels` the names come from `Intl.DisplayNames` for the `locale`, or are "Hour", "Minute" and "AM/PM" where the runtime has none.',
        '- With a 12-hour clock the day period is a `radiogroup` named by `labels.dayPeriod`. Its two options are `radio` buttons named by the words the locale uses for AM and PM, and the chosen one is checked.',
        '- `disabled` makes the fields read-only and reports the fields and both options as disabled.',
        '- The fields open the number pad and select their text on focus, so typing replaces the value. When the hour is complete the focus moves to the minute.',
        '- On the web the Tab key moves through the hour, the minute and the day period, which is one tab stop on the chosen option. There an arrow key moves to the other option and chooses it, and Space chooses the focused one. The focused field shows the `focusedFieldBorder` color in place of the browser outline.',
        '- The fields and the options are at least 44 points tall. A field is at least 52 points wide and an option at least 48.',
        '- Text follows the system font size up to `maxFontSizeMultiplier`, and the fields widen with it.',
        '- In a right-to-left layout the hour stays to the left of the minute, as a time is written there too.',
        '- Nothing in the component animates.',
        '- TimePicker has no visible label and no error message. Supply the text that says what the time is for.',
      ].join('\n'),
    },
  },
  args: {
    value: EVENING,
    locale: 'ko',
    disabled: false,
  },
  argTypes: {
    locale: {
      control: 'select',
      options: ['ko', 'en-US', 'ja', 'zh-CN', 'id', 'de'],
      description: 'BCP-47 tag that decides the clock layout and words',
    },
    hourCycle: {
      control: 'radio',
      options: [undefined, 'h12', 'h23'],
      description: "Overrides the locale's hour cycle",
    },
    disabled: {
      control: 'boolean',
      description: 'Keeps the time visible but not editable',
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof TimePicker>;

export default meta;

type Story = StoryObj<typeof meta>;

function ControlledPicker(props: TimePickerProps) {
  const [value, setValue] = useState(props.value);

  useEffect(() => setValue(props.value), [props.value]);

  return (
    <StoryStack>
      <TimePicker {...props} onChange={setValue} value={value} />
      <StoryText>
        Value: {value.toLocaleString(props.locale, {timeStyle: 'short'})}
      </StoryText>
    </StoryStack>
  );
}

/**
 * A reminder time kept in state. `onChange` hands back a new `Date` on the
 * same day, with the hours and the minutes the user typed.
 */
export const Usage: Story = {
  render: () => <ReminderTime />,
};

/**
 * Change a control to see the picker respond. Type into either field, or
 * press the day period.
 */
export const Basic: Story = {
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Type into either field or pick the day period. Switch the locale control to compare clocks."
        title="Entry time"
      />
      <StorySection label="Time">
        <ControlledPicker {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * The same time in six locales. The hour cycle, the order of the parts, the
 * separator and the day period words all follow the locale.
 */
export const Locales: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="The same 21:05 in six locales: Korean puts the day period first and English last, while Japanese, Chinese, Indonesian and German use a 24-hour clock, Indonesian with a dot."
        title="Locale clocks"
      />
      <StoryGrid>
        {(['ko', 'en-US', 'ja', 'zh-CN', 'id', 'de'] as const).map((locale) => (
          <StorySpecimen key={locale} label={locale}>
            <ControlledPicker locale={locale} value={EVENING} />
          </StorySpecimen>
        ))}
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * `hourCycle` forces a 12-hour or a 24-hour clock, for an application with its
 * own setting for it. The words and the separator stay those of the locale.
 */
export const HourCycleOverride: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="An explicit hour cycle keeps the locale's words and separator."
        title="Hour cycle"
      />
      <StoryGrid>
        <StorySpecimen label="ja · h12">
          <ControlledPicker hourCycle="h12" locale="ja" value={EVENING} />
        </StorySpecimen>
        <StorySpecimen label="en-US · h23">
          <ControlledPicker hourCycle="h23" locale="en-US" value={EVENING} />
        </StorySpecimen>
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * A time that is shown but cannot be edited, for example while a form is
 * being saved.
 */
export const Disabled: Story = {
  args: {disabled: true, locale: 'en-US'},
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Use disabled when the time cannot change; the value stays readable."
        title="Locked time"
      />
      <StorySection label="Time">
        <ControlledPicker {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};
