import React, {
  cloneElement,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
  useCallback,
  useMemo,
  useRef,
  isValidElement,
  type ReactElement,
} from 'react';
import type {
  LayoutChangeEvent,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {styled, css} from 'kstyled';
import {useLayoutDirection} from '../../../hooks/useLayoutDirection';
import {useTheme} from '../../../providers/ThemeProvider';
import {mirroredMargins} from '../../../utils/direction';
import {Typography} from '../../uis/Typography/Typography';
import {Button} from '../../uis/Button/Button';
import {Icon} from '../../uis/Icon/Icon';

const Container = styled.View`
  flex: 1;
  justify-content: center;
  align-items: center;

  flex-direction: row;
`;

const AlertDialogContainer = styled.View<{$size?: AlertDialogSizeType}>`
  flex: 0.87;
  background-color: ${({theme}) => theme.bg.basic};
  padding-top: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size * 1.25;
    return $size === 'small' ? 16 : $size === 'large' ? 24 : 20;
  }};
  padding-right: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size * 1.25;
    return $size === 'small' ? 16 : $size === 'large' ? 24 : 20;
  }};
  padding-bottom: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size * 1.75;
    return $size === 'small' ? 22 : $size === 'large' ? 32 : 28;
  }};
  padding-left: ${({$size = 'medium'}) => {
    if (typeof $size === 'number') return $size * 1.5;
    return $size === 'small' ? 18 : $size === 'large' ? 28 : 24;
  }};
  border-radius: 8px;
`;

const TitleRow = styled.View`
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
`;

const BodyRow = styled.View<{$marginTop: number; $marginBottom: number}>`
  margin-top: ${({$marginTop}) => $marginTop};
  margin-bottom: ${({$marginBottom}) => $marginBottom};
  flex-shrink: 1;
`;

const ActionRow = styled.View<{$marginTop: number}>`
  margin-top: ${({$marginTop}) => $marginTop};
  padding-right: 4px;
  flex-direction: row;
`;

export type AlertDialogSizeType = 'small' | 'medium' | 'large' | number;

export type AlertDialogStyles = {
  /**
   * The dialog card. It takes 87% of the screen width through `flex: 0.87`;
   * set `flex: 0` and a `width` to size it yourself.
   */
  container?: StyleProp<ViewStyle>;
  /** The row with the title and the close button. */
  titleContainer?: StyleProp<ViewStyle>;
  /** The title text. It applies only when `title` is a string. */
  title?: StyleProp<TextStyle>;
  /** The view around the body, which sets the space above and below it. */
  bodyContainer?: StyleProp<ViewStyle>;
  /** The body text. It applies only when `body` is a string. */
  body?: StyleProp<TextStyle>;
  /** The row of action buttons below the body. */
  actionContainer?: StyleProp<ViewStyle>;
};

export type AlertDialogOptions = {
  /**
   * Styles for each part: `container`, `titleContainer`, `title`,
   * `bodyContainer`, `body` and `actionContainer`.
   */
  styles?: AlertDialogStyles;
  /**
   * The heading. A string is also the name assistive technology reads for
   * the dialog; with an element, or without a title, that name is
   * `accessibilityLabel`.
   */
  title?: string | ReactElement;
  /**
   * Names the dialog for assistive technology when `title` is not a string.
   * Default "Alert dialog". Pass a translated string in an application that
   * is not in English.
   */
  accessibilityLabel?: string;
  /**
   * The message below the title. A string is set in the body text style; an
   * element is rendered as it is.
   */
  body?: string | ReactElement;
  /** Opacity of the black layer behind the dialog, from 0 to 1. Default 0.2. */
  backdropOpacity?: number;
  /**
   * Whether a press outside the dialog closes it. Default `true`. With
   * `false`, the close button, the Android back button and Escape on the web
   * still close it.
   */
  closeOnTouchOutside?: boolean;
  /**
   * The buttons below the body, in one row. Each gets an equal share of the
   * width, with 12 points between two buttons; a `style` on the element is
   * applied after that. Pressing one does not close the dialog: call
   * `alertDialog.close()` in its `onPress`.
   */
  actions?: ReactElement[];
  /**
   * Shows the X button at the end of the title row. Default `true`. Its
   * accessible name is `closeAccessibilityLabel`.
   */
  showCloseButton?: boolean;
  /**
   * Names the X button for assistive technology. Default "Close dialog".
   * Pass a translated string in an application that is not in English.
   */
  closeAccessibilityLabel?: string;
  /**
   * Scales the title, the body text, the close icon, the padding and the
   * spacing together. The title is 14, 16 or 18 points for `small`, `medium`
   * and `large`; a number is the title's font size and the rest follows from
   * it. Default `medium`.
   */
  size?: AlertDialogSizeType;
  /**
   * Draws the heading in place of `title`. Still pass a string `title`: it
   * stays the dialog's accessible name. Called as a function while the dialog
   * renders, so it cannot use hooks itself.
   */
  renderHeader?: (context: AlertDialogRenderContext) => ReactElement | null;
  /**
   * Draws the body in place of `body`, for content such as a form field. It
   * receives `close`. Called as a function while the dialog renders, so it
   * cannot use hooks itself.
   */
  renderBody?: (context: AlertDialogRenderContext) => ReactElement | null;
  /**
   * Returns the buttons in place of `actions`; they are laid out the same
   * way. It receives `close`, so a button can close the dialog from its
   * `onPress`. Called as a function while the dialog renders, so it cannot
   * use hooks itself.
   */
  renderActions?: (context: AlertDialogRenderContext) => ReactElement[] | null;
};

export type AlertDialogRenderContext = {
  /** Closes the dialog, as `alertDialog.close()` does. */
  close: () => void;
};

export type AlertDialogProps = {
  /**
   * Style of the layer that fills the window behind the dialog: it dims the
   * screen and centers the dialog. Set `alignItems` or a padding to move the
   * dialog, and use `styles.container` for the dialog itself.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Shows or hides a dialog you render yourself instead of opening it through
   * `useCPK()`. Once it is set, the dialog reads its content from the props,
   * and `open()` on the ref does nothing.
   */
  visible?: boolean;
  /**
   * Called when the dialog is asked to close: the close button, a press
   * outside it, the Android back button, Escape on the web, the VoiceOver
   * escape gesture, or `close()`. With `visible` set, set it to `false` here.
   */
  onClose?: () => void;
} & AlertDialogOptions;

export type AlertDialogContext = {
  /**
   * Shows the dialog with these options. The options are kept as passed: to
   * change what an open dialog shows, call `open()` again. A call with
   * nothing to show, no title, body, actions or render slot, does nothing.
   * An empty `actions` array is no actions.
   */
  open(alertDialogOptions: AlertDialogOptions): void;
  /** Hides the dialog. */
  close(): void;
};

// The area outside takes the touch that starts on it, and nothing else.
const claimTouch = (): boolean => true;

// The type asks for options, but a JavaScript caller may pass none. An empty
// list of actions draws nothing, so it is not content.
const hasContent = (options: AlertDialogOptions | undefined): boolean =>
  !!options &&
  [
    options.title,
    options.body,
    options.actions?.length,
    options.renderHeader,
    options.renderBody,
    options.renderActions,
  ].some(Boolean);

function AlertDialogImpl(
  {
    accessibilityLabel: accessibilityLabelProp,
    actions: actionsProp,
    backdropOpacity: backdropOpacityProp,
    body: bodyProp,
    closeAccessibilityLabel: closeAccessibilityLabelProp,
    closeOnTouchOutside: closeOnTouchOutsideProp,
    onClose,
    renderHeader: renderHeaderProp,
    renderBody: renderBodyProp,
    renderActions: renderActionsProp,
    showCloseButton: showCloseButtonProp,
    size: sizeProp,
    style,
    styles: stylesProp,
    title: titleProp,
    visible: visibleProp,
  }: AlertDialogProps,
  ref: React.Ref<AlertDialogContext>,
): ReactElement {
  const [openedOptions, setOpenedOptions] = useState<AlertDialogOptions | null>(
    null,
  );
  const [uncontrolledVisible, setUncontrolledVisible] = useState(false);
  const {theme} = useTheme();
  const isControlled = visibleProp !== undefined;
  const visible = isControlled ? visibleProp : uncontrolledVisible;
  const options = isControlled
    ? {
        accessibilityLabel: accessibilityLabelProp,
        actions: actionsProp,
        backdropOpacity: backdropOpacityProp,
        body: bodyProp,
        closeAccessibilityLabel: closeAccessibilityLabelProp,
        renderHeader: renderHeaderProp,
        renderBody: renderBodyProp,
        renderActions: renderActionsProp,
        closeOnTouchOutside: closeOnTouchOutsideProp,
        showCloseButton: showCloseButtonProp,
        size: sizeProp,
        styles: stylesProp,
        title: titleProp,
      }
    : openedOptions;

  useEffect(() => {
    if (isControlled || visible) return;
    const timeoutId = setTimeout(() => {
      setOpenedOptions(null);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [isControlled, visible]);

  const handleClose = useCallback(() => {
    onClose?.();
    if (!isControlled) setUncontrolledVisible(false);
  }, [isControlled, onClose]);

  const handleOpen = useCallback(
    (alertDialogOptions: AlertDialogOptions) => {
      // An empty card over a dimmed screen says nothing and asks nothing.
      if (isControlled || !hasContent(alertDialogOptions)) return;
      setOpenedOptions(alertDialogOptions);
      setUncontrolledVisible(true);
    },
    [isControlled],
  );

  useImperativeHandle(
    ref,
    () => ({
      open: handleOpen,
      close: handleClose,
    }),
    [handleOpen, handleClose],
  );

  const {
    accessibilityLabel = 'Alert dialog',
    backdropOpacity = 0.2,
    closeAccessibilityLabel = 'Close dialog',
    title,
    body,
    renderHeader,
    renderBody,
    renderActions,
    styles,
    actions,
    closeOnTouchOutside = true,
    showCloseButton = true,
    size = 'medium',
  } = options ?? {};

  // Calculate sizes based on size prop
  const sizeConfig = useMemo(() => {
    if (typeof size === 'number') {
      return {
        titleFontSize: size,
        bodyFontSize: size * 0.875,
        iconSize: size * 1.125,
        actionMarginTop: size * 1.25,
        bodyMarginTop: size * 0.75,
        bodyMarginBottom: size * 0.5,
      };
    }

    switch (size) {
      case 'small':
        return {
          titleFontSize: 14,
          bodyFontSize: 12,
          iconSize: 16,
          actionMarginTop: 16,
          bodyMarginTop: 10,
          bodyMarginBottom: 6,
        };
      case 'large':
        return {
          titleFontSize: 18,
          bodyFontSize: 16,
          iconSize: 20,
          actionMarginTop: 24,
          bodyMarginTop: 14,
          bodyMarginBottom: 10,
        };
      default: // 'medium'
        return {
          titleFontSize: 16,
          bodyFontSize: 14,
          iconSize: 18,
          actionMarginTop: 20,
          bodyMarginTop: 12,
          bodyMarginBottom: 8,
        };
    }
  }, [size]);

  // A scrim subdues the background in either theme. A white dark-mode overlay
  // washes out the page and reverses the dialog's foreground hierarchy.
  const backdropColor = useMemo(
    () => `rgba(0,0,0,${backdropOpacity})`,
    [backdropOpacity],
  );

  // Memoize shadow styles
  const shadowStyles = useMemo(
    () =>
      Platform.OS !== 'web'
        ? {
            shadowOffset: {width: 0, height: 4},
            shadowColor: theme.text.basic,
          }
        : {},
    [theme.text.basic],
  );

  // Memoize container styles
  const containerStyles = useMemo(
    () => StyleSheet.flatten([shadowStyles, styles?.container]),
    [shadowStyles, styles?.container],
  );

  // Memoize backdrop press handler
  const handleBackdropPress = useCallback(() => {
    if (closeOnTouchOutside) handleClose();
  }, [closeOnTouchOutside, handleClose]);

  const handleCloseButtonPress = handleClose;
  const renderContext = useMemo(() => ({close: handleClose}), [handleClose]);

  // Memoize title content
  const titleContent = useMemo(
    () =>
      renderHeader ? (
        renderHeader(renderContext)
      ) : typeof title === 'string' ? (
        <Typography.Heading3
          style={[{fontSize: sizeConfig.titleFontSize}, styles?.title]}
        >
          {title}
        </Typography.Heading3>
      ) : (
        title
      ),
    [
      renderHeader,
      renderContext,
      title,
      sizeConfig.titleFontSize,
      styles?.title,
    ],
  );

  // Not every browser lets the keyboard into a scroll view by itself, so on
  // the web a body that scrolls is a tab stop. One that fits is not.
  const bodyHeights = useRef({content: 0, view: 0});
  const [bodyScrolls, setBodyScrolls] = useState(false);
  const measureBody = useCallback(
    (heights: Partial<{content: number; view: number}>) => {
      Object.assign(bodyHeights.current, heights);
      const {content, view} = bodyHeights.current;

      // A pixel of rounding is not a reason to scroll.
      setBodyScrolls(view > 0 && content - view > 1);
    },
    [],
  );
  // Memoize body content
  const bodyContent = useMemo(
    () =>
      renderBody ? (
        renderBody(renderContext)
      ) : typeof body === 'string' ? (
        // Only text scrolls by itself. An element can be a list, which must
        // not sit in another scroll view.
        <ScrollView
          alwaysBounceVertical={false}
          {...(Platform.OS === 'web'
            ? {
                onContentSizeChange: (_width: number, content: number) =>
                  measureBody({content}),
                onLayout: (event: LayoutChangeEvent) =>
                  measureBody({view: event.nativeEvent.layout.height}),
                ...(bodyScrolls ? {tabIndex: 0 as const} : null),
              }
            : null)}
          style={bodyScrollStyle}
          testID="alert-dialog-body-scroll"
        >
          <Typography.Body3
            style={[{fontSize: sizeConfig.bodyFontSize}, styles?.body]}
          >
            {body}
          </Typography.Body3>
        </ScrollView>
      ) : (
        body
      ),
    [
      renderBody,
      renderContext,
      body,
      bodyScrolls,
      measureBody,
      sizeConfig.bodyFontSize,
      styles?.body,
    ],
  );

  const [rtl, onActionsLayout] = useLayoutDirection();
  // Memoize actions content
  const renderedActions = useMemo(
    () => (renderActions ? renderActions(renderContext) : actions),
    [renderActions, renderContext, actions],
  );
  const actionsContent = useMemo(
    () =>
      renderedActions ? (
        <ActionRow
          $marginTop={sizeConfig.actionMarginTop}
          onLayout={onActionsLayout}
          style={styles?.actionContainer}
        >
          {renderedActions.map((action, index) =>
            isValidElement<{style?: StyleProp<ViewStyle>}>(action)
              ? cloneElement(action, {
                  key: `action-${index}`,
                  style: [
                    {
                      flex: 1,
                      ...mirroredMargins(
                        {left: index !== 0 ? 12 : 0, right: 0},
                        rtl,
                      ),
                    },
                    action.props.style,
                  ],
                })
              : action,
          )}
        </ActionRow>
      ) : null,
    [
      onActionsLayout,
      renderedActions,
      rtl,
      sizeConfig.actionMarginTop,
      styles?.actionContainer,
    ],
  );

  // Memoize close button content
  const closeButtonContent = useMemo(
    () =>
      showCloseButton ? (
        <Button
          accessibilityLabel={closeAccessibilityLabel}
          onPress={handleCloseButtonPress}
          borderRadius={24}
          text={
            <Icon
              color={theme.text.basic}
              name="X"
              size={sizeConfig.iconSize}
            />
          }
          type="text"
        />
      ) : null,
    [
      showCloseButton,
      closeAccessibilityLabel,
      handleCloseButtonPress,
      sizeConfig.iconSize,
      theme.text.basic,
    ],
  );

  const scrollsBody = !renderBody && typeof body === 'string';

  const titleSlotStyle = useMemo(() => ({flex: 1, minWidth: 0}), []);

  const AlertDialogContent = useMemo(
    () => (
      <Container
        testID="alert-dialog-overlay"
        style={[
          css`
            background-color: ${backdropColor};
          `,
          style,
        ]}
      >
        <View
          // A target for the pointer only, with nothing to read and nothing
          // to focus. A pressable is a tab stop on the web, and as the first
          // one in the modal it took the focus when the dialog opened.
          accessible={false}
          aria-hidden
          collapsable={false}
          importantForAccessibility="no"
          onResponderRelease={handleBackdropPress}
          onStartShouldSetResponder={claimTouch}
          style={StyleSheet.absoluteFill}
          testID="alert-dialog-backdrop"
        />

        <AlertDialogContainer
          $size={size}
          accessibilityRole="alert"
          accessibilityLabel={
            typeof title === 'string' ? title : accessibilityLabel
          }
          accessibilityViewIsModal
          aria-modal
          // aria-modal belongs to a dialog. Native has no such role and keeps
          // "alert", which announces the dialog when it opens.
          {...(Platform.OS === 'web' ? {role: 'alertdialog' as const} : null)}
          // VoiceOver's escape gesture closes the dialog, as the Android back
          // button does.
          onAccessibilityEscape={handleClose}
          style={[scrollsBody && containerInWindowStyle, containerStyles]}
        >
          <TitleRow style={styles?.titleContainer}>
            <View style={titleSlotStyle}>{titleContent}</View>
            {closeButtonContent}
          </TitleRow>
          <BodyRow
            $marginTop={sizeConfig.bodyMarginTop}
            $marginBottom={sizeConfig.bodyMarginBottom}
            style={styles?.bodyContainer}
          >
            {bodyContent}
          </BodyRow>
          {actionsContent}
        </AlertDialogContainer>
      </Container>
    ),
    [
      backdropColor,
      style,
      handleBackdropPress,
      handleClose,
      title,
      accessibilityLabel,
      size,
      containerStyles,
      scrollsBody,
      styles?.titleContainer,
      styles?.bodyContainer,
      sizeConfig.bodyMarginTop,
      sizeConfig.bodyMarginBottom,
      titleContent,
      closeButtonContent,
      bodyContent,
      actionsContent,
      titleSlotStyle,
    ],
  );

  return (
    // https://github.com/facebook/react-native/issues/48526#issuecomment-2579478884
    <View>
      <Modal
        animationType="fade"
        onRequestClose={handleClose}
        transparent={true}
        visible={visible}
      >
        {/* Android draws the modal window edge-to-edge, so adjustResize no
            longer lifts it: without padding there, the keyboard covered a
            dialog's field, notices and actions on short phones. */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'web' ? undefined : 'padding'}
          style={keyboardAvoidingStyle}
        >
          {AlertDialogContent}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const keyboardAvoidingStyle = {flex: 1};
// A long text gives way to the title and the actions.
const containerInWindowStyle: ViewStyle = {maxHeight: '90%'};
const bodyScrollStyle: ViewStyle = {flexGrow: 0};

export const AlertDialog = React.memo(
  forwardRef<AlertDialogContext, AlertDialogProps>(AlertDialogImpl),
);

export default AlertDialog;
