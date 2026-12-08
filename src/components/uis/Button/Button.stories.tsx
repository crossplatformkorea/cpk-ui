import {action} from 'storybook/actions';
import {useEffect, useState} from 'react';
import type {Meta, StoryObj} from '@storybook/react';

import {withThemeProvider} from '../../../../.storybook/decorators';
import {
  StoryCanvas,
  StoryRow,
  StorySection,
  StoryStack,
} from '../../../../.storybook/story-ui';

import type {ButtonColorType, ButtonSizeType, ButtonType} from './Button';
import {Button} from './Button';
import ProfileFormActions from './Button.example';
import type {ThemeParam} from '../../../utils/theme';
import {Icon} from '../Icon/Icon';

const buttonTypes: ButtonType[] = ['outlined', 'solid', 'text'];
const buttonSizes: ButtonSizeType[] = ['large', 'medium', 'small'];

const buttonColors: ButtonColorType[] = [
  'primary',
  'success',
  'info',
  'warning',
  'danger',
  'light',
  'secondary',
];

const customButtonTheme: ThemeParam = {
  light: {
    button: {
      primary: {bg: '#0057B8', text: '#FFFFFF'},
    },
  },
  dark: {
    button: {
      primary: {bg: '#68A7FF', text: '#08162B'},
    },
  },
};

const meta = {
  title: 'Actions/Button',
  component: Button,
  parameters: {
    docs: {
      description: {
        component:
          'A labeled command. Use `solid` for the main action of a screen, `outlined` for the action beside it, and `text` for a low-emphasis command; a text button hugs its label instead of stretching. While `loading` is on the button keeps its size and shows a spinner, and a button without `onPress` is disabled. For a command that is an icon alone, use IconButton. For a press target with your own content, use CustomPressable.',
      },
      accessibility: [
        '- The button has the `button` role. Its name is the `accessibilityLabel`, or the `text` when that is a string. When `text` is an element, supply an `accessibilityLabel`.',
        '- It reports itself as disabled when `disabled` is set, when there is no `onPress`, and while `loading` is on. While `loading` is on it also reports itself as busy, and it keeps its name although the label is hidden.',
        '- On the web it takes focus with Tab and is pressed with Enter or Space. A disabled or loading button leaves the tab order.',
        '- At the default text size a `medium` button is about 46 points tall, a `small` or `text` button 38 and a `large` one 54. On iOS and Android `hitSlop` extends the touch area 8 points past every edge, as far as the bounds of the parent view reach; the web has no hit slop, so give a small button room there.',
        '- Press feedback is a change of opacity on iOS and the web and a ripple on Android. The button has no animation of its own to reduce.',
      ].join('\n'),
    },
  },
  args: {
    text: 'Create release',
    type: 'solid',
    color: 'primary',
    size: 'medium',
    onPress: action('onPress'),
  },
  argTypes: {
    type: {
      control: 'select',
      options: buttonTypes,
    },
    color: {
      control: 'select',
      options: buttonColors,
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
    },
  },
  decorators: [
    (Story, context) =>
      withThemeProvider(
        Story,
        context,
        context.parameters.customTheme as ThemeParam | undefined,
      ),
  ],
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The end of a form. `loading` keeps the main button's size while the request
 * runs, and `disabled` holds the other button back until it ends.
 */
export const Usage: Story = {
  render: () => <ProfileFormActions />,
};

/** Change a control to see the button respond. */
export const Basic: Story = {
  args: {
    text: 'Create release',
    type: 'solid',
    color: 'primary',
    size: 'medium',
    onPress: action('onPress'),
  },
};

/**
 * An outlined button for the action that sits beside the main one, such as
 * opening the documentation next to a create command.
 */
export const Secondary: Story = {
  args: {
    text: 'View documentation',
    type: 'outlined',
    color: 'secondary',
    size: 'large',
    onPress: action('onPress'),
  },
};

export const IntrinsicLabel: Story = {
  args: {
    text: 'Add entry',
    type: 'outlined',
    size: 'small',
    borderRadius: 16,
    style: {alignSelf: 'center'},
    styles: {text: {fontWeight: 'bold'}},
    testID: 'intrinsic-label-button',
  },
  parameters: {
    docs: {
      description: {
        story:
          'Hold, release, and press again. Every word must remain visible with the same bounds on Android, iOS, and web; changing underlay opacity must not flatten the label parent.',
      },
    },
  },
};

/**
 * The same check on a solid, medium button that sizes itself to its label:
 * the label keeps its bounds while the button is held and released.
 */
export const IntrinsicSolidLabel: Story = {
  ...IntrinsicLabel,
  args: {
    ...IntrinsicLabel.args,
    type: 'solid',
    size: 'medium',
    testID: 'intrinsic-solid-label-button',
  },
};

export const WrappingLabel: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Default one line and wrapping long labels">
        <StoryStack style={{maxWidth: 220}}>
          <Button
            onPress={action('single-line')}
            testID="single-line-label-button"
            text="Request an invitation to the shared workspace"
          />
          <Button
            numberOfLines={0}
            onPress={action('wrapping')}
            testID="wrapping-label-button"
            text="Request an invitation to the shared workspace"
          />
          <Button
            numberOfLines={2}
            onPress={action('two-lines')}
            testID="two-line-label-button"
            text="Send an invitation to every member of the shared workspace at once"
            type="outlined"
          />
        </StoryStack>
      </StorySection>
    </StoryCanvas>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'String labels stay on one line by default. Long translated labels can opt into wrapping with numberOfLines={0} (no limit) or a fixed maximum; the label shrinks inside the button and stays centred.',
      },
    },
  },
};

/**
 * A destructive command in the `danger` color. Use it for an action the user
 * cannot undo, and keep it apart from the main action.
 */
export const Danger: Story = {
  args: {
    text: 'Delete release',
    type: 'solid',
    color: 'danger',
    size: 'small',
    onPress: action('onPress'),
  },
};

function LoadingCycleExample() {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <StoryCanvas>
      <StorySection label="Press repeatedly; save returns to idle without reparenting">
        <StoryStack>
          {buttonTypes.map((type) => (
            <Button
              key={type}
              borderRadius={0}
              disabled={loading}
              loading={loading}
              onPress={() => setLoading(true)}
              styles={{disabled: {opacity: 0.82}}}
              testID={`loading-cycle-${type}`}
              text="Save"
              type={type}
            />
          ))}
        </StoryStack>
      </StorySection>
    </StoryCanvas>
  );
}

/**
 * Press a button to see it load for a moment and return. Each type keeps its
 * size while the spinner replaces the label, so nothing around it moves.
 */
export const LoadingCycle: Story = {
  render: () => <LoadingCycleExample />,
};

/**
 * The fill and the label color come from `button.primary` in the theme.
 * Change them in the provider's custom theme to recolor every primary button
 * at once instead of styling each one.
 */
export const CustomTheme: Story = {
  args: {
    text: 'Brand action',
  },
  parameters: {
    customTheme: customButtonTheme,
    controls: {include: ['text']},
  },
};

/**
 * One button recolored through `styles.container` and `styles.text`. The icon
 * in `startElement` follows the label's color.
 */
export const CustomForegroundWithIcon: Story = {
  args: {
    startElement: <Icon name="UserPlus" />,
    styles: {
      container: {backgroundColor: '#9F2347'},
      text: {color: '#FFF4F7'},
    },
    text: 'Invite',
  },
};

/**
 * Every type at every named size, the seven colors, and buttons with an
 * icon, loading, disabled and with a numeric size, side by side.
 */
export const VisualMatrix: Story = {
  render: () => (
    <StoryCanvas>
      <StorySection label="Variants">
        <StoryStack>
          {buttonTypes.map((type) => (
            <StoryRow key={type}>
              {buttonSizes.map((size) => (
                <Button
                  key={size}
                  onPress={action(`${type}-${size}`)}
                  size={size}
                  style={{minWidth: 132}}
                  text={`${type} ${size}`}
                  type={type}
                />
              ))}
            </StoryRow>
          ))}
        </StoryStack>
      </StorySection>
      <StorySection label="Colors">
        <StoryRow>
          {buttonColors.map((color) => (
            <Button
              color={color}
              key={color}
              onPress={action(color)}
              text={color}
            />
          ))}
        </StoryRow>
      </StorySection>
      <StorySection label="Content and states">
        <StoryRow>
          <Button
            onPress={action('leading-icon')}
            startElement={<Icon name="Plus" />}
            text="Create"
          />
          <Button
            endElement={<Icon name="ArrowRight" />}
            onPress={action('trailing-icon')}
            text="Continue"
          />
          <Button loading onPress={action('loading')} text="Saving" />
          <Button disabled onPress={action('disabled')} text="Disabled" />
          <Button
            onPress={action('custom-size')}
            size={20}
            text="Custom size"
          />
        </StoryRow>
      </StorySection>
    </StoryCanvas>
  ),
};

export const RoundedPressFeedback: Story = {
  args: {
    text: 'Create project',
    borderRadius: 28,
    onPress: action('create-project'),
  },
  parameters: {
    docs: {
      description: {
        story:
          'On Android, hold and drag across the pill edges: one foreground Material ripple stays inside the rounded surface. Loading retains the same native content parents.',
      },
    },
  },
};
