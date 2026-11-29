import {action} from '@storybook/addon-actions';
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
          'The primary command component. Choose solid for the main action, outlined for a secondary action, and text for low-emphasis commands. Text buttons hug their label with 8px/16px padding and keep the pressed underlay. Loading preserves the button footprint; disabled removes interaction.',
      },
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
      description: 'Visual style of the button (solid, outlined, or text)',
    },
    color: {
      control: 'select',
      options: buttonColors,
      description: 'Color variant of the button',
    },
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large', 16, 20, 24, 32],
      description:
        'Button size: "small" (8/16px), "medium" (12/24px), "large" (16/24px), or custom number for calculated padding',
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

export const Basic: Story = {
  args: {
    text: 'Create release',
    type: 'solid',
    color: 'primary',
    size: 'medium',
    onPress: action('onPress'),
  },
};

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
            text="Request to join the shared household ledger"
          />
          <Button
            numberOfLines={0}
            onPress={action('wrapping')}
            testID="wrapping-label-button"
            text="Request to join the shared household ledger"
          />
          <Button
            numberOfLines={2}
            onPress={action('two-lines')}
            testID="two-line-label-button"
            text="Send a request to every member of the shared household ledger at once"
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

export const LoadingCycle: Story = {
  render: () => <LoadingCycleExample />,
};

export const CustomTheme: Story = {
  args: {
    text: 'Brand action',
  },
  parameters: {
    customTheme: customButtonTheme,
    controls: {include: ['text']},
  },
};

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
    text: 'Create ledger',
    borderRadius: 28,
    onPress: action('create-ledger'),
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
