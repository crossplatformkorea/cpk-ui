/**
 * @name Menu
 *
 * A short list of actions that opens next to the element that triggers it.
 */
import React, {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import {useTheme} from '../../../providers/ThemeProvider';
import {isRTLAt, physicalLeft} from '../../../utils/direction';
import {keyOf, type KeyEventLike} from '../../../utils/keyboard';
import {useReduceMotion} from '../../uis/Calendar/useCalendarState';
import {Typography} from '../../uis/Typography/Typography';
import {MARGIN, placeMenu, type Rect, type Size} from './utils';

export type MenuPlacement =
  'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';

export type MenuItem = {
  text: string;
  onPress?: () => void;
  /** An icon before the text. */
  startElement?: ReactElement;
  disabled?: boolean;
  /** Shows the action in the danger color, for deleting and the like. */
  destructive?: boolean;
  testID?: string;
};

type Styles = {
  /** The wrapper around `children`, which the menu is measured from. */
  anchor?: StyleProp<ViewStyle>;
  menu?: StyleProp<ViewStyle>;
  item?: StyleProp<ViewStyle>;
  text?: StyleProp<TextStyle>;
};

export type MenuProps = {
  testID?: string;
  visible: boolean;
  /**
   * Called when the menu should close: an action was chosen, or the user
   * pressed outside it, pressed Escape or the Android back button, or used
   * the VoiceOver escape gesture. Set `visible` to `false` in response.
   */
  onDismiss: () => void;
  items: MenuItem[];
  /**
   * The element the menu opens from, usually a button that shows it. The
   * menu wraps it in a view of the same size, and that wrapper takes the
   * element's place in the layout: put alignment, margins and `flex` on
   * `styles.anchor`, not on the element.
   */
  children: ReactNode;
  /**
   * Which side of the element the menu opens on and which edge it lines up
   * with. It flips to the other side when there is no room.
   */
  placement?: MenuPlacement;
  /** Names the menu for assistive technology. */
  accessibilityLabel?: string;
  styles?: Styles;
};

const FADE_MS = 120;

const MIN_WIDTH = 160;
const MAX_WIDTH = 280;

/**
 * Tells `children` how far below the top of the screen measureInWindow starts
 * counting. On Android that is the top inset of the window: the anchor is
 * measured from under the status bar, while the modal is laid out from the top
 * of the screen, which put the menu a status bar too high. The inset is
 * measured inside the modal, so a hidden status bar counts as none; until that
 * answer arrives, the status bar's nominal height stands in.
 */
function WindowTop({
  children,
}: {
  children: (top: number) => ReactElement;
}): ReactElement {
  if (Platform.OS !== 'android') {
    return children(0);
  }

  return (
    <SafeAreaProvider
      initialMetrics={{
        frame: {x: 0, y: 0, width: 0, height: 0},
        insets: {
          top: StatusBar.currentHeight ?? 0,
          right: 0,
          bottom: 0,
          left: 0,
        },
      }}
    >
      <SafeAreaInsetsContext.Consumer>
        {(insets) => children(insets?.top ?? 0)}
      </SafeAreaInsetsContext.Consumer>
    </SafeAreaProvider>
  );
}

export function Menu({
  testID = 'menu',
  visible,
  onDismiss,
  items,
  children,
  placement = 'bottom-start',
  accessibilityLabel,
  styles,
}: MenuProps): ReactElement {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();
  const windowSize = useWindowDimensions();
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const itemRefs = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const [anchor, setAnchor] = useState<Rect>();
  const [menuSize, setMenuSize] = useState<Size>();
  const opacity = useRef(new Animated.Value(0)).current;

  // Find the anchor each time the menu opens; it may have moved.
  useEffect(() => {
    if (!visible) {
      setAnchor(undefined);
      setMenuSize(undefined);
      opacity.setValue(0);

      return;
    }

    anchorRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({x, y, width, height});
    });
  }, [opacity, visible]);

  const place = (windowTop: number): {left: number; top: number} | undefined =>
    anchor && menuSize
      ? placeMenu(
          {...anchor, y: anchor.y + windowTop},
          menuSize,
          windowSize,
          placement,
          isRTLAt(anchorRef.current),
        )
      : undefined;
  // Never wider than the window, however narrow.
  const maxWidth = Math.min(MAX_WIDTH, windowSize.width - MARGIN * 2);
  const positioned = !!(anchor && menuSize);

  // On the web, focus starts on the first action, as the ARIA menu pattern
  // expects; the arrow keys take it from there.
  const firstEnabled = items.findIndex((item) => !item.disabled);

  useEffect(() => {
    if (positioned && Platform.OS === 'web') {
      (
        itemRefs.current[firstEnabled] as {focus?: () => void} | null
      )?.focus?.();
    }
  }, [firstEnabled, positioned]);

  useEffect(() => {
    if (!positioned) {
      return;
    }

    if (reduceMotion) {
      opacity.setValue(1);

      return;
    }

    const fade = Animated.timing(opacity, {
      toValue: 1,
      duration: FADE_MS,
      useNativeDriver: Platform.OS !== 'web',
    });

    fade.start();

    return () => fade.stop();
  }, [opacity, positioned, reduceMotion]);

  const choose = (item: MenuItem): void => {
    onDismiss();
    item.onPress?.();
  };

  const focusItem = (index: number): void => {
    (itemRefs.current[index] as {focus?: () => void} | null)?.focus?.();
  };

  const onKeyDown = (index: number, event: KeyEventLike): void => {
    const enabled = items
      .map((item, itemIndex) => (item.disabled ? -1 : itemIndex))
      .filter((itemIndex) => itemIndex !== -1);
    const at = enabled.indexOf(index);
    const targets: Record<string, number | undefined> = {
      ArrowDown: enabled[(at + 1) % enabled.length],
      ArrowUp: enabled[(at - 1 + enabled.length) % enabled.length],
      Home: enabled[0],
      End: enabled[enabled.length - 1],
    };
    const key = keyOf(event);
    const target = key === undefined ? undefined : targets[key];

    if (target !== undefined) {
      event.preventDefault?.();
      focusItem(target);
    }
  };

  return (
    <>
      <View
        collapsable={false}
        ref={anchorRef}
        style={[baseStyles.anchor, styles?.anchor]}
        testID={`${testID}-anchor`}
      >
        {children}
      </View>
      <Modal
        animationType="none"
        onRequestClose={onDismiss}
        statusBarTranslucent
        transparent
        visible={visible}
      >
        <WindowTop>
          {(windowTop) => {
            const position = place(windowTop);

            return (
              <>
                <Pressable
                  // The menu is left with Escape or the back button, not by tabbing
                  // to an invisible element.
                  accessible={false}
                  focusable={false}
                  onPress={onDismiss}
                  style={StyleSheet.absoluteFill}
                  tabIndex={-1}
                  testID={`${testID}-backdrop`}
                />
                <Animated.View
                  accessibilityLabel={accessibilityLabel}
                  accessibilityViewIsModal
                  aria-label={accessibilityLabel}
                  // VoiceOver ignores what is outside a modal view, so its escape
                  // gesture has to close the menu.
                  onAccessibilityEscape={onDismiss}
                  onLayout={(event) => {
                    const {width, height} = event.nativeEvent.layout;

                    setMenuSize((current) =>
                      current &&
                      current.width === width &&
                      current.height === height
                        ? current
                        : {width, height},
                    );
                  }}
                  role="menu"
                  style={[
                    baseStyles.menu,
                    {
                      backgroundColor: theme.bg.basic,
                      borderColor: theme.role.border,
                      shadowColor: theme.text.basic,
                      maxHeight: windowSize.height - MARGIN * 2,
                      maxWidth,
                      minWidth: Math.min(MIN_WIDTH, maxWidth),
                      opacity,
                    },
                    // Laid out off screen until both measurements are in.
                    position
                      ? {top: position.top, ...physicalLeft(position.left)}
                      : baseStyles.unplaced,
                    styles?.menu,
                  ]}
                  testID={testID}
                >
                  {/* Scrolls only when the actions do not fit the window. */}
                  <ScrollView
                    bounces={false}
                    keyboardShouldPersistTaps="handled"
                    style={baseStyles.scroll}
                  >
                    {items.map((item, index) => (
                      <Pressable
                        accessibilityLabel={item.text}
                        accessibilityRole="menuitem"
                        accessibilityState={{disabled: !!item.disabled}}
                        disabled={item.disabled}
                        key={`${index}-${item.text}`}
                        onPress={() => choose(item)}
                        ref={(node) => {
                          itemRefs.current[index] = node;
                        }}
                        style={({pressed}) => [
                          baseStyles.item,
                          pressed && {backgroundColor: theme.role.underlay},
                          styles?.item,
                        ]}
                        testID={item.testID ?? `${testID}-item-${index}`}
                        {...(Platform.OS === 'web'
                          ? {
                              onKeyDown: (event: KeyEventLike) =>
                                onKeyDown(index, event),
                            }
                          : null)}
                      >
                        {item.startElement}
                        <Typography.Body2
                          numberOfLines={1}
                          style={[
                            {
                              color: item.disabled
                                ? theme.text.disabled
                                : item.destructive
                                  ? theme.role.danger
                                  : theme.text.basic,
                            },
                            baseStyles.text,
                            styles?.text,
                          ]}
                        >
                          {item.text}
                        </Typography.Body2>
                      </Pressable>
                    ))}
                  </ScrollView>
                </Animated.View>
              </>
            );
          }}
        </WindowTop>
      </Modal>
    </>
  );
}

const baseStyles = StyleSheet.create({
  anchor: {
    // As wide as the trigger, so the menu lines up with it even when the
    // parent stretches its children.
    alignSelf: 'flex-start',
  },
  scroll: {
    flexGrow: 0,
  },
  menu: {
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 6,
    // Clear of the rounded corners, so a pressed row does not poke out.
    paddingVertical: 8,
    position: 'absolute',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.16,
    shadowRadius: 12,
  },
  unplaced: {
    left: -9999,
    top: 0,
  },
  item: {
    alignItems: 'center',
    columnGap: 12,
    flexDirection: 'row',
    minHeight: 44,
    paddingHorizontal: 16,
  },
  text: {
    flexShrink: 1,
  },
});

export default Menu;
