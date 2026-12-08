import type {StyleProp, ViewStyle, TextStyle} from 'react-native';

/**
 * Common size types used across components
 */
export type ComponentSize = 'small' | 'medium' | 'large';

/**
 * Common variant types for styled components
 */
export type ComponentVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'light'
  | 'dark';

/**
 * Position types for various components
 */
export type Position = 'left' | 'right' | 'top' | 'bottom' | 'center';

/**
 * Common styles interface that most components should accept
 */
export interface BaseStyles {
  /** The outermost view of the component. */
  container?: StyleProp<ViewStyle>;
  /** The view around what the component shows, inside the container. */
  content?: StyleProp<ViewStyle>;
  /** The text the component shows. */
  text?: StyleProp<TextStyle>;
}

/**
 * Base props that most UI components should accept
 */
export interface BaseComponentProps {
  /**
   * Identifies the outermost view of the component in tests. A component
   * with parts inside derives their ids from it, as `<testID>-<part>`.
   */
  testID?: string;
  /** Style of the outermost view of the component. */
  style?: StyleProp<ViewStyle>;
  /**
   * Stops the component from responding to the user. A component that takes
   * no input leaves it out of its props.
   */
  disabled?: boolean;
}

/**
 * Props for components that can be pressed
 */
export interface PressableComponentProps extends BaseComponentProps {
  /** Called when the component is pressed. */
  onPress?: () => void;
  /** Opacity of the component while it is pressed, from 0 to 1. */
  activeOpacity?: number;
  /** Dims the component and stops it from being pressed. */
  disabled?: boolean;
}

/**
 * Animation configuration interface
 */
export interface AnimationOptions {
  /** How long the animation runs, in milliseconds. */
  duration?: number;
  /** How long to wait before the animation starts, in milliseconds. */
  delay?: number;
  /**
   * Runs the animation on the native thread. Only transforms and opacity can
   * be animated there, and the web has no native driver.
   */
  useNativeDriver?: boolean;
  /**
   * Maps the progress of the animation, from 0 to 1, to the eased progress.
   * The functions of React Native's `Easing` fit.
   */
  easing?: (value: number) => number;
}

/**
 * Accessibility props interface
 */
export interface AccessibilityProps {
  /** The name assistive technology reads for the element. */
  accessibilityLabel?: string;
  /** What happens when the element is used, read after its name. */
  accessibilityHint?: string;
  /** What kind of element it is, such as `button` or `checkbox`. */
  accessibilityRole?: string;
  /** The states assistive technology reports for the element. */
  accessibilityState?: {
    /** The element cannot be used. */
    disabled?: boolean;
    /** The element is the chosen one of a set, such as a tab. */
    selected?: boolean;
    /** Whether a checkbox, radio or switch is on; `mixed` is partly on. */
    checked?: boolean | 'mixed';
    /** The element is loading or working, and its content may change. */
    busy?: boolean;
    /** Whether the content the element controls is shown. */
    expanded?: boolean;
  };
}
