import {useEffect, useState} from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryGrid,
  StoryHeader,
  StorySection,
  StorySpecimen,
  StoryStack,
  StorySurface,
  StoryText,
} from '../../../../.storybook/story-ui';
import {
  SegmentedControl,
  type SegmentedControlColorType,
  type SegmentedControlItem,
  type SegmentedControlProps,
  type SegmentedControlSizeType,
  type SegmentedControlVariantType,
} from './SegmentedControl';
import {Typography} from '../Typography/Typography';
import ActivityPeriod from './SegmentedControl.example';

const releaseChannels: SegmentedControlItem[] = [
  {value: 'preview', text: 'Preview'},
  {value: 'beta', text: 'Beta'},
  {value: 'stable', text: 'Stable'},
];

type ReleaseChannel = 'preview' | 'beta' | 'stable';

const meta = {
  title: 'Inputs/SegmentedControl',
  component: SegmentedControl,
  parameters: {
    docs: {
      description: {
        component:
          'A row of segments for choosing one, with every choice visible, usually to switch the view or the mode of what is below it. Keep `selectedValue` in state and update it in `onValueChange`. The segments share the width equally, so use two to four with short labels. For an answer in a form use RadioGroup, for a longer list Select, and for the sections of a screen Tabs.',
      },
      accessibility: [
        '- With `role="tablist"` the control is a tab list and each segment a `tab`, reported as selected. Use it when the control switches the content below it; the default suits a choice that is not a set of views.',
        '- Each segment is a pressable with the `button` role. Its name is the `accessibilityLabel` of its item, or its `text` when that is a string. An element as `text` gives no name, so set `accessibilityLabel` on that item.',
        '- The selected segment is reported as selected, and as pressed on the web. A disabled control is dimmed and reports every segment as disabled.',
        '- With `accessibilityLabel` the outer view is a `group` with that name, which says what is being chosen. Without it the control has no role and no name.',
        '- On the web every enabled segment is a tab stop, and Enter or Space presses it. The arrow keys do not move between segments.',
        '- A segment is as tall as one line of text plus its padding: about 38 points at `medium`, 34 at `small` and 46 at `large`. Each segment is measured. A segment under 44 points tall takes presses above and below itself, past the border of the row, so that its target is 44 points tall. In a control too narrow for 44 point segments, the first segment also takes presses before the row and the last one after it, up to 44 points wide. A segment between two others is not widened, because both sides belong to its neighbors. A parent that clips its overflow cuts these parts off.',
        '- A `capsule` has a fixed height, so its labels stop growing at 125% of the system text size; `maxFontSizeMultiplier` changes the limit. An `outlined` control grows with its text.',
        '- Nothing is animated: the highlight moves at once.',
      ].join('\n'),
    },
  },
  args: {
    values: releaseChannels,
    selectedValue: 'beta',
    variant: 'outlined',
    color: 'primary',
    size: 'medium',
    role: 'group',
    disabled: false,
    borderRadius: 6,
  },
  argTypes: {
    variant: {
      control: 'radio',
      options: ['outlined', 'capsule'] satisfies SegmentedControlVariantType[],
    },
    role: {
      control: 'radio',
      options: ['group', 'tablist'],
    },
    color: {
      control: 'select',
      options: [
        'primary',
        'secondary',
        'success',
        'danger',
        'warning',
        'info',
        'light',
      ] satisfies SegmentedControlColorType[],
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
    },
    disabled: {
      control: 'boolean',
    },
    borderRadius: {
      control: {type: 'number', min: 0, max: 16, step: 1},
    },
  },
  decorators: [withThemeProvider],
} satisfies Meta<typeof SegmentedControl>;

export default meta;

type Story = StoryObj<typeof meta>;

function ControlledControl(props: SegmentedControlProps) {
  const [selectedValue, setSelectedValue] = useState(props.selectedValue);

  useEffect(() => setSelectedValue(props.selectedValue), [props.selectedValue]);

  return (
    <StoryStack style={{maxWidth: 620}}>
      <SegmentedControl
        {...props}
        onValueChange={setSelectedValue}
        selectedValue={selectedValue}
      />
      <StoryText>Selected value: {String(selectedValue)}</StoryText>
    </StoryStack>
  );
}

function SizePreview({size}: {size: SegmentedControlSizeType}) {
  const [selectedValue, setSelectedValue] = useState('beta');

  return (
    <SegmentedControl
      borderRadius={6}
      onValueChange={(value) => setSelectedValue(String(value))}
      selectedValue={selectedValue}
      size={size}
      values={releaseChannels}
    />
  );
}

function ColorPreview({color}: {color: SegmentedControlColorType}) {
  const [selectedValue, setSelectedValue] = useState('beta');

  return (
    <SegmentedControl
      color={color}
      onValueChange={(value) => setSelectedValue(String(value))}
      selectedValue={selectedValue}
      size="small"
      values={releaseChannels}
    />
  );
}

/**
 * A period switch above the content it changes. The selected value lives in
 * your state: pass it back in `onValueChange`.
 */
export const Usage: Story = {
  render: () => (
    <View style={{maxWidth: 420}}>
      <ActivityPeriod />
    </View>
  ),
};

/**
 * Change a control to compare size, color, radius and the disabled state.
 * Press a segment to select it.
 */
export const Basic: Story = {
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Use controls to compare size, color, radius, and disabled behavior. The selected value remains controlled."
        title="Release channel"
      />
      <StorySection label="Selection">
        <ControlledControl {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};

/**
 * The control changes one region of the screen and leaves the rest in place.
 * This is its main use: a few views of the same thing.
 */
export const ContentSwitching: Story = {
  args: {},
  render: () => {
    const [selectedValue, setSelectedValue] = useState<ReleaseChannel>('beta');
    const content: Record<
      ReleaseChannel,
      {title: string; description: string}
    > = {
      preview: {
        title: 'Preview builds',
        description: 'Generated for pull requests and internal review.',
      },
      beta: {
        title: 'Beta channel',
        description: 'Published for teams validating the next release.',
      },
      stable: {
        title: 'Stable channel',
        description: 'Recommended for production applications.',
      },
    };

    return (
      <StoryCanvas>
        <StoryHeader
          description="A segmented control changes one region without changing the page hierarchy."
          title="Channel settings"
        />
        <StorySection label="Distribution">
          <StoryStack style={{maxWidth: 620}}>
            <SegmentedControl
              onValueChange={(value) =>
                setSelectedValue(String(value) as ReleaseChannel)
              }
              selectedValue={selectedValue}
              values={releaseChannels}
            />
            <StorySurface>
              <Typography.Heading3>
                {content[selectedValue].title}
              </Typography.Heading3>
              <Typography.Body2>
                {content[selectedValue].description}
              </Typography.Body2>
            </StorySurface>
          </StoryStack>
        </StorySection>
      </StoryCanvas>
    );
  },
};

/**
 * The three preset sizes and a numeric one. `size` changes the padding of the
 * segments, and with it their height.
 */
export const Sizes: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="Sizes change the padding of the segments, and with it their height. The text size stays the same."
        title="Size scale"
      />
      <StoryGrid>
        {(['small', 'medium', 'large', 28] as const).map((size) => (
          <StorySpecimen
            key={String(size)}
            label={typeof size === 'number' ? 'Custom' : size}
            // One size to a row, at a width where every label fits.
            style={{flexBasis: '100%'}}
            value={String(size)}
          >
            <View style={{width: '100%'}}>
              <SizePreview size={size} />
            </View>
          </StorySpecimen>
        ))}
      </StoryGrid>
    </StoryCanvas>
  ),
};

const entryTypes: SegmentedControlItem[] = [
  {value: 'all', text: 'All'},
  {value: 'expense', text: 'Expense'},
  {value: 'income', text: 'Income'},
];

function CapsulePreview(
  props: Partial<SegmentedControlProps> & {label: string},
) {
  const [selectedValue, setSelectedValue] = useState<string | number>(
    'expense',
  );

  return (
    <SegmentedControl
      accessibilityLabel={props.label}
      onValueChange={setSelectedValue}
      role="tablist"
      selectedValue={selectedValue}
      values={entryTypes}
      variant="capsule"
      {...props}
    />
  );
}

/**
 * `variant="capsule"`: a rounded track 44 points tall, on which the selected
 * segment is a 36 point capsule of its own. It is a compact filter for the
 * list below it, so here it is a tab list. `colors` takes a fill that is
 * data, such as the color of the list being filtered; `size` sets the height
 * of the track.
 */
export const Capsule: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="A fixed-height track with an independent selected capsule, for a filter above a list."
        title="Capsule"
      />
      <StorySection label="Theme color">
        <View style={{maxWidth: 420}}>
          <CapsulePreview label="Entry type" />
        </View>
      </StorySection>
      <StorySection label="A color of your own">
        <View style={{maxWidth: 420}}>
          <CapsulePreview
            colors={{selected: '#0A7B62', selectedText: '#FFFFFF'}}
            label="Entry type, in the color of the list"
          />
        </View>
      </StorySection>
      <StoryGrid>
        {(['small', 'medium', 'large'] as const).map((size) => (
          <StorySpecimen
            key={size}
            label={size}
            style={{flexBasis: '100%'}}
            value={
              {small: '36 / 28', medium: '44 / 36', large: '52 / 44'}[size]
            }
          >
            <View style={{width: '100%'}}>
              <CapsulePreview label={`Entry type, ${size}`} size={size} />
            </View>
          </StorySpecimen>
        ))}
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * Each theme color as the fill of the selected segment. Pick the one that
 * matches the meaning of the surrounding screen.
 */
export const SemanticColors: Story = {
  args: {},
  render: () => (
    <StoryCanvas>
      <StoryHeader
        description="Semantic color changes emphasis only; labels and selection behavior remain consistent."
        title="Color roles"
      />
      <StoryGrid>
        {(
          [
            'primary',
            'secondary',
            'success',
            'info',
            'warning',
            'danger',
          ] as SegmentedControlColorType[]
        ).map((color) => (
          <StorySpecimen key={color} label={color}>
            <View style={{width: '100%'}}>
              <ColorPreview color={color} />
            </View>
          </StorySpecimen>
        ))}
      </StoryGrid>
    </StoryCanvas>
  ),
};

/**
 * A control that cannot be changed for now. It is dimmed, and the selected
 * segment stays highlighted, so the current value is still readable.
 */
export const Disabled: Story = {
  args: {
    disabled: true,
    selectedValue: 'stable',
  },
  render: (args) => (
    <StoryCanvas>
      <StoryHeader
        description="Use disabled only when the mode cannot currently change; preserve the selected value for context."
        title="Unavailable selection"
      />
      <StorySection label="Locked channel">
        <ControlledControl {...args} />
      </StorySection>
    </StoryCanvas>
  ),
};
