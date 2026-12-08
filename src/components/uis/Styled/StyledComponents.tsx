import {Animated, View} from 'react-native';
import {styled, type StyledComponent} from 'kstyled';
import {getTheme, onSurfaceColor} from '../../../utils/theme';
import {Typography} from '../Typography/Typography';

export type ButtonType =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light';

type CheckboxWrapperProps = {
  $type: ButtonType;
  $disabled?: boolean;
  $checked?: boolean;
};

// Annotated, here and below, so the emitted declaration names the base
// component: `styled.View` alone is declared over `any`.
export const CheckboxWrapperOutlined: StyledComponent<
  typeof View,
  CheckboxWrapperProps
> = styled(View)<CheckboxWrapperProps>`
  border-width: 1px;
  border-color: ${({theme, $type, $disabled}) => {
    const resolvedTheme = getTheme(theme);

    if ($disabled) {
      return resolvedTheme.bg.disabled;
    }
    return $type === 'light'
      ? resolvedTheme.role.primary
      : onSurfaceColor(resolvedTheme, $type ?? 'primary');
  }};
`;

type RadioButtonWrapperProps = {
  $type: ButtonType;
  $selected?: boolean;
  $disabled?: boolean;
  $size?: 'small' | 'medium' | 'large' | number;
};

export const RadioButtonWrapper: StyledComponent<
  typeof View,
  RadioButtonWrapperProps
> = styled(View)<RadioButtonWrapperProps>`
  width: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size;
    return $size === 'small' ? 16 : $size === 'large' ? 24 : 20;
  }};
  height: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size;
    return $size === 'small' ? 16 : $size === 'large' ? 24 : 20;
  }};
  border-radius: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size / 2;
    return $size === 'small' ? 8 : $size === 'large' ? 12 : 10;
  }};
  margin: 0px 6px;
  justify-content: center;
  align-items: center;
  border-width: 1px;
  border-color: ${({theme, $type, $selected, $disabled}) => {
    const resolvedTheme = getTheme(theme);

    if ($disabled) {
      return resolvedTheme.bg.disabled;
    }
    const buttonColor =
      $type === 'light'
        ? resolvedTheme.role.primary
        : resolvedTheme.button[$type ?? 'primary'].bg;
    return $selected ? buttonColor : resolvedTheme.text.basic;
  }};
  background-color: transparent;
`;

// RadioWrapper Component
type RadioWrapperProps = {
  $type: ButtonType;
  $disabled?: boolean;
  $selected?: boolean;
};

// `Animated.View` by name, not React Native 0.88's private
// `ReactNativeElement` path.
export const RadioWrapper: StyledComponent<
  typeof Animated.View,
  RadioWrapperProps
> = styled(Animated.View)<RadioWrapperProps>`
  flex: 1;
  align-self: stretch;
  background-color: ${({theme, $type, $disabled, $selected}) => {
    const resolvedTheme = getTheme(theme);

    if ($disabled) {
      return resolvedTheme.bg.disabled;
    }
    if (!$selected) {
      return 'transparent';
    }
    return $type === 'light'
      ? resolvedTheme.role.primary
      : resolvedTheme.button[$type ?? 'primary'].bg;
  }};
`;

// ColoredText Component
export const ColoredText = styled(Typography.Body2)<{
  $type: ButtonType;
  $disabled?: boolean;
  $selected?: boolean;
  $size?: 'small' | 'medium' | 'large' | number;
}>`
  color: ${({theme, $selected, $type, $disabled}) => {
    const resolvedTheme = getTheme(theme);

    if ($disabled) {
      return undefined;
    }
    if (!$selected) {
      return resolvedTheme.text.basic;
    }
    return $type === 'light'
      ? resolvedTheme.role.primary
      : resolvedTheme.button[$type ?? 'primary'].bg;
  }};
  font-size: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size * 0.7;
    return $size === 'small' ? 12 : $size === 'large' ? 16 : 14;
  }}px;
`;
