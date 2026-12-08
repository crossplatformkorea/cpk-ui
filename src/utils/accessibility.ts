import type {AccessibilityProps} from '../types/common';

/**
 * Generate accessibility props for button-like components
 */
export function getButtonAccessibilityProps(
  label: string,
  disabled?: boolean,
  pressed?: boolean,
): AccessibilityProps {
  return {
    accessibilityRole: 'button',
    accessibilityLabel: label,
    accessibilityState: {
      disabled: disabled ?? false,
      ...(pressed !== undefined && {selected: pressed}),
    },
  };
}

/**
 * Generate accessibility props for checkbox components
 */
export function getCheckboxAccessibilityProps(
  label: string,
  checked: boolean,
  disabled?: boolean,
): AccessibilityProps {
  return {
    accessibilityRole: 'checkbox',
    accessibilityLabel: label,
    accessibilityState: {
      checked,
      disabled: disabled ?? false,
    },
  };
}

/**
 * Generate accessibility props for radio button components
 */
export function getRadioAccessibilityProps(
  label: string,
  selected: boolean,
  disabled?: boolean,
): AccessibilityProps {
  return {
    accessibilityRole: 'radio',
    accessibilityLabel: label,
    accessibilityState: {
      selected,
      disabled: disabled ?? false,
    },
  };
}

/**
 * Generate accessibility props for text input components.
 *
 * No role is set: a `TextInput` already exposes the native editable role, and
 * `accessibilityRole: 'text'` would make screen readers announce it as static
 * text. React Native's `accessibilityState` has no required or invalid state,
 * so both are announced through the hint after the placeholder.
 *
 * @param words What to say for required and for invalid, in the language of
 * the screen. English when left out.
 */
export function getTextInputAccessibilityProps(
  label: string,
  placeholder?: string,
  required?: boolean,
  invalid?: boolean,
  words: {required?: string; invalid?: string} = {},
): AccessibilityProps {
  const hint = [
    placeholder,
    required && (words.required ?? 'Required'),
    invalid && (words.invalid ?? 'Invalid'),
  ]
    .filter((part): part is string => Boolean(part))
    .join('. ');

  return {
    accessibilityLabel: label,
    ...(hint && {accessibilityHint: hint}),
  };
}

/**
 * Generate accessibility props for switch/toggle components
 */
export function getSwitchAccessibilityProps(
  label: string,
  value: boolean,
  disabled?: boolean,
): AccessibilityProps {
  return {
    accessibilityRole: 'switch',
    accessibilityLabel: label,
    accessibilityState: {
      checked: value,
      disabled: disabled ?? false,
    },
  };
}

/**
 * Generate accessibility props for expandable components (like Accordion)
 */
export function getExpandableAccessibilityProps(
  label: string,
  expanded: boolean,
): AccessibilityProps {
  return {
    accessibilityRole: 'button',
    accessibilityLabel: label,
    accessibilityState: {
      expanded,
    },
    accessibilityHint: expanded
      ? 'Double tap to collapse'
      : 'Double tap to expand',
  };
}
