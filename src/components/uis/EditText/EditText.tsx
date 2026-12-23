import type {
  ComponentRef,
  ForwardRefExoticComponent,
  MutableRefObject,
  ReactNode,
  RefAttributes,
  RefCallback,
  RefObject,
} from 'react';
import React, {
  forwardRef,
  isValidElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import type {
  ColorValue,
  StyleProp,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {
  AccessibilityInfo,
  Platform,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import {css} from 'kstyled';

import {Icon} from '../Icon/Icon';
import {cloneElemWithDefaultColors} from '../../../utils/guards';
import {useTheme} from '../../../providers/ThemeProvider';
import {Typography} from '../Typography/Typography';
import {getFontFamilies} from '../Typography/fontFamilies';
import {getTextInputAccessibilityProps} from '../../../utils/accessibility';
import {mirroredMargins} from '../../../utils/direction';
import {growFromContent} from '../../../utils/flex';
import {isWeb} from '../../../utils/platform';
import {useHoverState} from '../../../hooks/useHoverState';
import {useLayoutDirection} from '../../../hooks/useLayoutDirection';

// A one-line input on the web clips its text and placeholder.
const webSingleLineInput = {overflow: 'hidden' as const};

export type EditTextStyles = {
  /**
   * The underlined or boxed view around the input and its start and end
   * elements. The outer view takes `style` instead.
   */
  container?: StyleProp<ViewStyle>;
  /** The row above the field with the label and the required mark. */
  labelContainer?: StyleProp<ViewStyle>;
  /** The label text. It applies only when `label` is a string. */
  label?: StyleProp<TextStyle>;
  /** The row that holds `startElement`, the input and `endElement`. */
  inputContainer?: StyleProp<TextStyle>;
  /** The native text input: its font, color and padding. */
  input?: StyleProp<TextStyle>;
  /** The error text below the field. It applies only when `error` is a string. */
  error?: StyleProp<TextStyle>;
  /** The character counter below the field. */
  counter?: StyleProp<TextStyle>;
};

export type EditTextSizeType = 'small' | 'medium' | 'large' | number;

export type EditTextStatus =
  'disabled' | 'error' | 'focused' | 'hovered' | 'basic';

type RenderType = (stats: EditTextStatus) => ReactElement;

type CustomRenderType =
  | (({color, status}: {color: string; status: EditTextStatus}) => ReactElement)
  | null;

/** One native line box for the given EditText size. Use longhands; axis padding does not replace edges. */
export function editTextInputMetrics(sizeConfig: {
  fontSize: number;
  padding: number;
}): {
  fontSize: number;
  lineHeight: number;
  paddingTop: number;
  paddingBottom: number;
} {
  return {
    fontSize: sizeConfig.fontSize,
    lineHeight: Math.round(sizeConfig.fontSize * 1.25),
    paddingTop: sizeConfig.padding,
    paddingBottom: Math.round(sizeConfig.padding * 1.2),
  };
}

export type EditTextSelectionColors = Pick<
  TextInputProps,
  'selectionColor' | 'cursorColor' | 'selectionHandleColor'
>;

/**
 * Caret, handles and selection highlight for an EditText.
 * iOS draws all three from `selectionColor` (its tint), so it gets the opaque caret colour and derives a
 * translucent highlight itself. Android draws the highlight from `selectionColor` and the caret and handles
 * from `cursorColor` / `selectionHandleColor`, so the highlight stays translucent there.
 */
export function editTextSelectionColors({
  os,
  caretColor,
  highlightColor,
}: {
  os: typeof Platform.OS;
  caretColor: ColorValue;
  highlightColor: ColorValue;
}): EditTextSelectionColors {
  if (os === 'android') {
    return {
      selectionColor: highlightColor,
      cursorColor: caretColor,
      selectionHandleColor: caretColor,
    };
  }

  return {selectionColor: caretColor};
}

/**
 * The ref value of a `TextInput`. React Native 0.88's generated types declare
 * `TextInput` as a function component, so its name no longer doubles as the
 * instance type. `ComponentRef` resolves to the right type on every version.
 */
type TextInputInstance = ComponentRef<typeof TextInput>;

export type EditTextLabels = {
  /** Read when the field is `required`. "Required" by default. */
  required?: string;
  /** Read while the field has an `error`. "Invalid" by default. */
  invalid?: string;
};

export type EditTextProps = {
  /**
   * Identifies the native input in tests. The outer view always has
   * `edit-text` and the bordered view around the input `container-touch`.
   * With `direction="row"` the view around the label and the field has
   * `label-and-field`.
   */
  testID?: TextInputProps['testID'];
  /**
   * A ref object that receives the native input, for example to call
   * `focus()`. A `ref` on the component receives the same input, and both can
   * be set at once. A callback `ref` may return a cleanup function, which is
   * called when the input goes away or the ref changes.
   */
  inputRef?:
    | MutableRefObject<TextInputInstance | undefined>
    | RefObject<TextInputInstance | null>;
  /**
   * Style of the outer view, which holds the label, the field and the row
   * with the error and the counter. It is as wide as its parent by default.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Styles for each part: `container`, `labelContainer`, `label`,
   * `inputContainer`, `input`, `error` and `counter`.
   */
  styles?: EditTextStyles;
  /**
   * Text size of the input and the label: `small` is 14, `medium` 16 and
   * `large` 18. A number is used as the font size. The padding, the required
   * mark, the error and the counter scale with it.
   */
  size?: EditTextSizeType;

  // Component
  /**
   * An element before the text, inside the field, such as a search icon. A
   * text or icon element takes the color of the field's current state unless
   * its own style sets one. Pass a function to draw the element yourself from
   * that color and the field's status.
   */
  startElement?: ReactElement | CustomRenderType;
  /**
   * An element after the text, inside the field, such as a button that clears
   * it or shows a password. It is colored like `startElement`, and a function
   * gets the same color and status.
   */
  endElement?: ReactElement | CustomRenderType;
  /**
   * Shows a red asterisk after the label, which needs a `label` to appear,
   * and tells assistive technology that the field is required: "Required" in
   * the accessibility hint on native and `aria-required` on the web.
   * Validation stays with the application.
   */
  required?: boolean;
  /**
   * Shown above the field, or before it with `direction="row"`. A string is
   * also the name assistive technology reads. Pass a function to draw the
   * label yourself from the field's status, and then give
   * `accessibilityLabel` as well.
   */
  label?: string | RenderType;
  /**
   * A message below the field. While it is set, the label, the border and the
   * text take the error color, and the input is reported as invalid:
   * "Invalid" in the accessibility hint on native and `aria-invalid` on the
   * web. A string is announced when it appears.
   * Pass a function to draw the message yourself from the field's status.
   */
  error?: string | RenderType;
  /**
   * Where the label sits. `column` puts it above the field. `row` puts it
   * before the field, on the same line, and the field takes the rest of the
   * width. The error and the counter stay below in both.
   */
  direction?: 'row' | 'column';
  /**
   * `underline` draws a line under the input. `boxed` draws a rounded border
   * around it and adds space between the label and the field.
   */
  decoration?: 'underline' | 'boxed';
  /**
   * The text in the field. Keep it in state and update it in `onChangeText`;
   * without it the field is held empty.
   */
  value?: TextInputProps['value'];
  /** Lets the text wrap onto further lines and aligns it to the top. */
  multiline?: TextInputProps['multiline'];
  /**
   * Called with the native event on every edit. `onChangeText` is the shorter
   * way to get the text.
   */
  onChange?: TextInputProps['onChange'];
  /** Called with the new text on every edit. */
  onChangeText?: TextInputProps['onChangeText'];
  /**
   * Shown in the field while it is empty. It also names the field for
   * assistive technology when there is no string `label` and no
   * `accessibilityLabel`.
   */
  placeholder?: TextInputProps['placeholder'];
  /** Color of the placeholder. Defaults to the theme's placeholder color. */
  placeholderColor?: TextInputProps['placeholderTextColor'];
  /** Called when the input gains focus. */
  onFocus?: TextInputProps['onFocus'] | undefined;
  /** Called when the input loses focus. */
  onBlur?: TextInputProps['onBlur'] | undefined;
  /**
   * `false` stops the user from typing and draws the field in the disabled
   * color. On the web the input and a string label are also marked disabled.
   */
  editable?: TextInputProps['editable'];
  /** Tells the system what the field holds, so it can offer to fill it in. */
  autoComplete?: TextInputProps['autoComplete'];
  /**
   * Which letters the keyboard capitalizes on its own. The default is `none`,
   * not React Native's `sentences`.
   */
  autoCapitalize?: TextInputProps['autoCapitalize'];
  /** Hides the characters as they are typed, for a password. */
  secureTextEntry?: TextInputProps['secureTextEntry'];
  /** Called when the user presses the return key of the keyboard. */
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  /** How many lines tall a `multiline` field is. */
  numberOfLines?: TextInputProps['numberOfLines'];
  /**
   * The most characters the field accepts. It also shows a counter below the
   * field, such as `12/120`.
   */
  maxLength?: TextInputProps['maxLength'];
  /** Hides the counter that `maxLength` adds. The limit still applies. */
  hideCounter?: boolean;
  /**
   * Names the field for assistive technology. Without it the name is the
   * `label` when that is a string, and otherwise the `placeholder`.
   */
  accessibilityLabel?: string;
  /**
   * The words assistive technology reads for a required and for an invalid
   * field on iOS and Android, where they are part of the hint. They are
   * English unless you pass them in the language of the screen.
   */
  labels?: EditTextLabels;

  /**
   * Any other `TextInput` prop, such as `keyboardType` or `returnKeyType`.
   * These are applied last, so a `style`, `testID`, `accessibilityLabel` or
   * `accessibilityHint` given here replaces the component's own, and a
   * `selectionColor` turns off the caret and selection colors the component
   * sets.
   */
  textInputProps?: Omit<
    TextInputProps,
    | 'value'
    | 'onChange'
    | 'numberOfLines'
    | 'multiline'
    | 'onChange'
    | 'onChangeText'
    | 'placeholder'
    | 'placeholderTextColor'
    | 'onFocus'
    | 'onBlur'
    | 'editable'
    | 'autoComplete'
    | 'autoCapitalize'
    | 'secureTextEntry'
    | 'onSubmitEditing'
    | 'maxLength'
  >;

  /**
   * Replaces the color the field takes in each state. One color at a time
   * paints the label, the border, the text and the start and end elements:
   * `disabled` wins over `error`, then `focused`, `hovered` and `placeholder`.
   * At rest the typed text takes `basic` instead of `placeholder`.
   */
  colors?: {
    /**
     * The typed text at rest: not focused, not hovered and without an error.
     * Defaults to the theme's text color.
     */
    basic?: string;
    /** While `editable` is `false`. Defaults to the theme's disabled text color. */
    disabled?: string;
    /**
     * While `error` is set. The error message itself keeps the theme's
     * validation color; restyle it with `styles.error`.
     */
    error?: string;
    /** While the input has focus. The caret and selection handles use it too. */
    focused?: string;
    /** On the web, while the pointer is over the field. */
    hovered?: string;
    /**
     * The label, the border and the start and end elements at rest: not
     * focused, not hovered and without an error. The typed text takes `basic`
     * then. This is not the color of the placeholder text, which is
     * `placeholderColor`.
     */
    placeholder?: string;
  };
};

const LIVE_REGION: ViewStyle = {flex: 1};
// An empty view placed like this adds nothing to the height of the field and
// is skipped by a `gap` on its parent.
const OUT_OF_FLOW: ViewStyle = {position: 'absolute'};

// Annotated so the emitted declaration uses the local `TextInputInstance`
// alias instead of React Native 0.88's private TextInput type path.
const EditTextContainer: ForwardRefExoticComponent<
  EditTextProps & RefAttributes<TextInputInstance>
> = forwardRef<TextInputInstance, EditTextProps>(
  (
    {
      testID,
      inputRef,
      textInputProps,
      style,
      styles,
      size = 'medium',
      label,
      error,
      startElement,
      endElement,
      multiline = false,
      value = '',
      placeholder,
      placeholderColor,
      onChange,
      onChangeText,
      onFocus,
      onBlur,
      onSubmitEditing,
      numberOfLines,
      maxLength,
      hideCounter = false,
      autoComplete,
      autoCapitalize = 'none',
      secureTextEntry = false,
      editable = true,
      direction = 'column',
      decoration = 'underline',
      colors = {},
      required = false,
      accessibilityLabel,
      labels,
    }: EditTextProps,
    ref,
  ): ReactElement => {
    const {theme} = useTheme();

    // Calculate sizes based on size prop
    const [rtl, onInputLayout] = useLayoutDirection();
    const sizeConfig = useMemo(() => {
      if (typeof size === 'number') {
        return {
          fontSize: size,
          labelFontSize: size,
          iconSize: size * 0.875,
          padding: size * 0.625,
          labelMargin: size * 0.875,
          errorFontSize: size * 0.75,
          counterFontSize: size * 0.75,
        };
      }

      switch (size) {
        case 'small':
          return {
            fontSize: 14,
            labelFontSize: 14,
            iconSize: 12,
            padding: 8,
            labelMargin: 12,
            errorFontSize: 10,
            counterFontSize: 10,
          };
        case 'large':
          return {
            fontSize: 18,
            labelFontSize: 18,
            iconSize: 16,
            padding: 12,
            labelMargin: 16,
            errorFontSize: 14,
            counterFontSize: 14,
          };
        default: // 'medium'
          return {
            fontSize: 16,
            labelFontSize: 16,
            iconSize: 14,
            padding: 10,
            labelMargin: 14,
            errorFontSize: 12,
            counterFontSize: 12,
          };
      }
    }, [size]);
    const [focused, setFocused] = useState(false);
    // The component always holds the input itself, so a press inside the
    // border can focus it whatever kind of ref the caller passes.
    const ownInputRef = useRef<TextInputInstance | null>(null);
    const setInputRef = useCallback(
      (instance: TextInputInstance | null): (() => void) => {
        const hold = (value: TextInputInstance | null): void => {
          ownInputRef.current = value;

          if (inputRef) {
            const target: {current: TextInputInstance | null | undefined} =
              inputRef;

            target.current = value;
          }
        };
        // From React 19 a callback ref may return a cleanup, which is then
        // called on detach in place of the callback with `null`.
        let cleanup: ReturnType<RefCallback<TextInputInstance>>;

        hold(instance);

        if (typeof ref === 'function') {
          cleanup = ref(instance);
        } else if (ref) {
          ref.current = instance;
        }

        // React calls this on detach and before it attaches a changed ref.
        return (): void => {
          hold(null);

          if (typeof cleanup === 'function') {
            cleanup();
          } else if (typeof ref === 'function') {
            ref(null);
          } else if (ref) {
            ref.current = null;
          }
        };
      },
      [inputRef, ref],
    );
    const {hovered, hoverProps} = useHoverState();

    // Memoize default container style
    const defaultContainerStyle = useMemo(
      () => css`
        flex-direction: ${direction};
      `,
      [direction],
    );

    // One order decides both the status and the color: disabled, error,
    // focused, hovered, then at rest.
    const status: EditTextStatus = useMemo(() => {
      if (!editable) return 'disabled';
      if (error) return 'error';
      if (focused) return 'focused';
      if (hovered) return 'hovered';
      return 'basic';
    }, [editable, error, focused, hovered]);

    // Memoize default color calculation
    const defaultColor = useMemo(() => {
      if (status === 'disabled') return colors.disabled || theme.text.disabled;
      if (status === 'error') return colors.error || theme.text.validation;
      if (status === 'focused') return colors.focused || theme.text.basic;
      if (status === 'hovered') return colors.hovered || theme.text.basic;
      return colors.placeholder || theme.text.placeholder;
    }, [
      status,
      colors.disabled,
      colors.error,
      colors.focused,
      colors.hovered,
      colors.placeholder,
      theme.text.disabled,
      theme.text.validation,
      theme.text.basic,
      theme.text.placeholder,
    ]);

    // The resting border is lighter than the resting label: the label is text
    // and keeps a readable contrast, the border only outlines the field.
    const labelPlaceholderColor = useMemo(
      () =>
        defaultColor === (colors.placeholder || theme.text.placeholder) && {
          color: colors.placeholder || theme.text.disabled,
        },
      [
        colors.placeholder,
        defaultColor,
        theme.text.disabled,
        theme.text.placeholder,
      ],
    );

    // Typed text at rest is content, not a hint, so it does not take the
    // placeholder gray the label and the border rest in.
    const inputColor =
      status === 'basic' ? colors.basic || theme.text.basic : defaultColor;

    const invalid = Boolean(error);
    // Required and invalid have no accessibility state in React Native, so
    // native reads them from the hint. The web has attributes for both.
    const {accessibilityHint} = getTextInputAccessibilityProps(
      '',
      undefined,
      required,
      invalid,
      labels,
    );

    // iOS has no live regions, so the message is announced when it appears.
    const announcedError = typeof error === 'string' ? error : '';

    useEffect(() => {
      if (Platform.OS === 'ios' && announcedError) {
        AccessibilityInfo.announceForAccessibility(announcedError);
      }
    }, [announcedError]);

    // Memoize render label function
    const renderLabel = useCallback((): ReactElement | null => {
      // Called, not rendered: a component made in here is a new one on every
      // change of focus, and would mount the label again.
      const wrap = (content: ReactNode): ReactElement => (
        <View
          style={[
            css`
              margin-bottom: ${
                decoration === 'boxed' && direction !== 'row'
                  ? sizeConfig.labelMargin
                  : 0
              }px;

              flex-direction: row;
              align-items: center;
            `,
            styles?.labelContainer,
          ]}
        >
          {content}
          {required ? (
            <Icon
              name="AsteriskBold"
              size={sizeConfig.iconSize}
              style={css`
                color: ${theme.role.danger};
                opacity: ${focused ? '1' : '0.5'};
              `}
            />
          ) : null}
        </View>
      );

      if (typeof label === 'string') {
        return wrap(
          <Typography.Heading5
            // The label of a disabled field is inactive with it.
            {...(isWeb() && !editable ? {'aria-disabled': true} : null)}
            style={[
              css`
                color: ${defaultColor};
                font-size: ${sizeConfig.labelFontSize}px;
              `,
              mirroredMargins({left: 0, right: 4}, rtl),
              styles?.label,
            ]}
          >
            {label}
          </Typography.Heading5>,
        );
      }

      return label ? wrap(label(status)) : null;
    }, [
      decoration,
      defaultColor,
      direction,
      editable,
      focused,
      label,
      required,
      rtl,
      sizeConfig,
      status,
      styles?.label,
      styles?.labelContainer,
      theme.role.danger,
    ]);

    // Memoize render container function
    const renderContainer = useCallback(
      (children: ReactNode): ReactElement => {
        return (
          <TouchableWithoutFeedback
            accessible={false}
            onPress={() => ownInputRef.current?.focus()}
            testID="container-touch"
          >
            <View
              style={[
                defaultContainerStyle,
                css`
                  flex-direction: ${direction};
                  align-items: ${direction === 'row' ? 'center' : 'flex-start'};
                  justify-content: ${
                    direction === 'row' ? 'flex-start' : 'space-between'
                  };
                  border-color: ${
                    labelPlaceholderColor
                      ? labelPlaceholderColor.color
                      : defaultColor
                  };
                `,
                decoration === 'boxed'
                  ? css`
                      border-radius: 4px;
                      border-width: 1px;
                      padding-left: ${sizeConfig.padding}px;
                      padding-right: ${sizeConfig.padding}px;
                    `
                  : css`
                      border-bottom-width: 1px;
                    `,
                // Beside the label, the field takes the rest of the row.
                direction === 'row' && growFromContent(styles?.container),
                styles?.container,
              ]}
            >
              {children}
            </View>
          </TouchableWithoutFeedback>
        );
      },
      [
        decoration,
        defaultColor,
        defaultContainerStyle,
        direction,
        labelPlaceholderColor,
        sizeConfig,
        styles?.container,
      ],
    );

    const inputMetrics = useMemo(
      () => editTextInputMetrics(sizeConfig),
      [sizeConfig],
    );

    const callerSelectionColor = textInputProps?.selectionColor;
    // A caller's `selectionColor` keeps React Native's own caret/handle fallback to it.
    const selectionColors = useMemo(
      () =>
        callerSelectionColor === undefined
          ? editTextSelectionColors({
              os: Platform.OS,
              caretColor: colors.focused || theme.text.basic,
              highlightColor: theme.role.underlay,
            })
          : undefined,
      [
        callerSelectionColor,
        colors.focused,
        theme.text.basic,
        theme.role.underlay,
      ],
    );

    // Memoize render input function
    const renderInput = useCallback((): ReactElement | null => {
      return (
        <View
          // Native has one direction for the whole app, and needs no event.
          onLayout={isWeb() ? onInputLayout : undefined}
          style={[
            direction === 'row'
              ? growFromContent(styles?.inputContainer)
              : css`
                  align-self: stretch;
                `,
            css`
              padding: ${
                decoration === 'boxed'
                  ? `${sizeConfig.padding * 0.4}px 0`
                  : `${sizeConfig.padding * 0.2}px 0`
              };

              flex-direction: row;
              align-items: center;
              justify-content: space-between;
              overflow: visible;
            `,
            styles?.inputContainer,
          ]}
        >
          <>
            {isValidElement(startElement)
              ? cloneElemWithDefaultColors({
                  element: startElement,
                  color: defaultColor,
                  style: mirroredMargins({left: -4, right: 4}, rtl),
                })
              : startElement?.({color: defaultColor, status})}
            <TextInput
              accessibilityHint={accessibilityHint}
              accessibilityLabel={
                accessibilityLabel ??
                (typeof label === 'string' ? label : placeholder)
              }
              // react-native-web renders `editable={false}` as read-only,
              // which still counts as an active field.
              {...(isWeb() && !editable ? {'aria-disabled': true} : null)}
              // The web has no hint. It has these two attributes instead.
              {...(isWeb()
                ? {'aria-invalid': invalid, 'aria-required': required}
                : null)}
              autoCapitalize={autoCapitalize}
              autoComplete={autoComplete}
              editable={editable}
              maxLength={maxLength}
              multiline={multiline}
              numberOfLines={numberOfLines}
              onBlur={(e) => {
                setFocused(false);
                onBlur?.(e);
              }}
              onChange={onChange}
              onChangeText={onChangeText}
              onFocus={(e) => {
                setFocused(true);
                onFocus?.(e);
              }}
              onSubmitEditing={onSubmitEditing}
              placeholder={placeholder}
              placeholderTextColor={placeholderColor || theme.text.placeholder}
              ref={setInputRef}
              secureTextEntry={secureTextEntry}
              {...selectionColors}
              style={[
                {
                  color: inputColor,
                  // Not `flex: 1`, which starts from no width: a field that
                  // nothing stretches would be narrower than its placeholder
                  // on iOS and Android.
                  ...growFromContent(styles?.input),
                  fontFamily: getFontFamilies(false)?.normal,
                  fontSize: inputMetrics.fontSize,
                  includeFontPadding: false,
                  lineHeight: inputMetrics.lineHeight,
                  overflow: 'visible',
                  paddingBottom: inputMetrics.paddingBottom,
                  paddingLeft: 0,
                  paddingRight: 0,
                  paddingTop: inputMetrics.paddingTop,
                  textAlignVertical: multiline ? 'top' : 'center',
                },
                // A browser keeps an input from shrinking below its own width
                // unless its minimum is 0, and Safari paints the placeholder
                // past the box of a one-line input that does not clip. A
                // multiline field is a textarea, which has to keep scrolling.
                isWeb() &&
                  css`
                    outline-width: 0;
                    min-width: 0;
                  `,
                isWeb() && !multiline && webSingleLineInput,
                styles?.input,
              ]}
              testID={testID}
              value={value}
              {...textInputProps}
            />
            {isValidElement(endElement)
              ? cloneElemWithDefaultColors({
                  element: endElement,
                  color: defaultColor,
                  style: mirroredMargins(
                    {left: 4, right: decoration === 'boxed' ? -8 : -4},
                    rtl,
                  ),
                })
              : endElement?.({color: defaultColor, status})}
          </>
        </View>
      );
    }, [
      accessibilityHint,
      accessibilityLabel,
      autoCapitalize,
      autoComplete,
      decoration,
      defaultColor,
      direction,
      editable,
      endElement,
      inputColor,
      inputMetrics,
      invalid,
      label,
      maxLength,
      multiline,
      numberOfLines,
      onBlur,
      onInputLayout,
      onChange,
      onChangeText,
      onFocus,
      onSubmitEditing,
      placeholder,
      placeholderColor,
      required,
      secureTextEntry,
      selectionColors,
      setInputRef,
      rtl,
      sizeConfig,
      startElement,
      status,
      styles?.input,
      styles?.inputContainer,
      testID,
      textInputProps,
      theme.text.placeholder,
      value,
    ]);

    // Memoize render error function
    const renderError = useCallback((): ReactElement | null => {
      return error ? (
        typeof error === 'string' ? (
          <Text
            style={[
              css`
                flex: 1;
                color: ${theme.text.validation};
                font-size: ${sizeConfig.errorFontSize}px;
              `,
              styles?.error,
            ]}
          >
            {error}
          </Text>
        ) : (
          error?.(status)
        )
      ) : null;
    }, [error, sizeConfig, status, styles?.error, theme.text.validation]);

    const hasStringError = typeof error === 'string' && error !== '';
    const field = (
      <>
        {renderLabel()}
        {renderContainer(renderInput())}
      </>
    );

    // Memoize render counter function
    const renderCounter = useCallback((): ReactElement | null => {
      if (hideCounter) {
        return null;
      }

      return maxLength ? (
        <Text
          style={[
            css`
              color: ${theme.text.placeholder};
              font-size: ${sizeConfig.counterFontSize}px;
            `,
            styles?.counter,
          ]}
        >{`${value.length}/${maxLength}`}</Text>
      ) : null;
    }, [
      hideCounter,
      maxLength,
      sizeConfig,
      styles?.counter,
      theme.text.placeholder,
      value.length,
    ]);

    return (
      <View
        {...hoverProps}
        style={[
          css`
            width: 100%;
          `,
          style,
        ]}
        testID="edit-text"
      >
        {direction === 'row' ? (
          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              gap: sizeConfig.padding,
            }}
            testID="label-and-field"
          >
            {field}
          </View>
        ) : (
          field
        )}
        <View
          style={
            renderError() || renderCounter()
              ? css`
                  margin-top: 6px;

                  flex-direction: ${
                    !renderError() && renderCounter() ? 'row-reverse' : 'row'
                  };
                  gap: 4px;
                `
              : OUT_OF_FLOW
          }
        >
          {/*
            The live region is there before the message, because a region
            that arrives together with its text is not reliably announced.
            While it is empty it takes no part in the layout. It has no
            style of its own to draw, so it is kept from being flattened away.
          */}
          <View
            accessibilityLiveRegion="polite"
            collapsable={false}
            style={hasStringError ? LIVE_REGION : OUT_OF_FLOW}
          >
            {hasStringError ? renderError() : null}
          </View>
          {hasStringError ? null : renderError()}
          {renderCounter()}
        </View>
      </View>
    );
  },
);

EditTextContainer.displayName = 'EditText';

// Export memoized EditText component for better performance
export const EditText = React.memo(
  EditTextContainer,
) as typeof EditTextContainer;

export default EditText;
