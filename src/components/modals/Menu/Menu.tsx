/**
 * @name Menu
 *
 * A short list of actions that opens next to the element that triggers it.
 */
import React, {
  useCallback,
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
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {isRTLAt, physicalLeft} from '../../../utils/direction';
import {keyOf, pressOnSpace, type KeyEventLike} from '../../../utils/keyboard';
import {useReduceMotion} from '../../uis/Calendar/useCalendarState';
import {Typography} from '../../uis/Typography/Typography';
import {MARGIN, placeMenu, type Rect, type Size} from './utils';

export type MenuPlacement =
  'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';

export type MenuItem = {
  /**
   * The action as it reads in the menu, and its name for assistive
   * technology. It stays on one line; text that does not fit is cut off.
   */
  text: string;
  /** Called when the action is chosen, right after the menu's `onDismiss`. */
  onPress?: () => void;
  /** An icon before the text. */
  startElement?: ReactElement;
  /**
   * Keeps the action in the menu, dimmed, and stops it being chosen. The
   * arrow keys skip it on the web.
   */
  disabled?: boolean;
  /** Shows the action in the danger color, for deleting and the like. */
  destructive?: boolean;
  /**
   * Identifies the action in tests. Without it, the menu's `testID` and the
   * position are used: `menu-item-0`.
   */
  testID?: string;
};

type Styles = {
  /** The wrapper around `children`, which the menu is measured from. */
  anchor?: StyleProp<ViewStyle>;
  /**
   * The floating panel. It is 160 to 280 points wide unless the window is
   * narrower.
   */
  menu?: StyleProp<ViewStyle>;
  /** One row of the menu. */
  item?: StyleProp<ViewStyle>;
  /** The text of one row. */
  text?: StyleProp<TextStyle>;
};

export type MenuProps = {
  /**
   * Identifies the menu panel in tests. The wrapper of the trigger, the area
   * outside and each action derive theirs from it: `menu-anchor`,
   * `menu-backdrop`, `menu-item-0`.
   */
  testID?: string;
  /**
   * Whether the menu is open. The trigger is measured each time this turns
   * true, so the menu follows a trigger that has moved.
   */
  visible: boolean;
  /**
   * Called when the menu should close: an action was chosen, or the user
   * pressed outside it, pressed Escape or the Android back button, or used
   * the VoiceOver escape gesture. Set `visible` to `false` in response.
   */
  onDismiss: () => void;
  /**
   * The actions, in the order the menu lists them. The list scrolls when it
   * is taller than the window.
   */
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
  /** Styles for each part: `anchor`, `menu`, `item` and `text`. */
  styles?: Styles;
};

const FADE_MS = 120;
const MIN_WIDTH = 160;
const MAX_WIDTH = 280;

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

  const measureAnchor = useCallback((): void => {
    anchorRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({x, y, width, height});
    });
  }, []);

  useEffect(() => {
    if (!visible) {
      setAnchor(undefined);
      setMenuSize(undefined);
      opacity.setValue(0);
    }
  }, [opacity, visible]);

  // Find the anchor each time the menu opens, as it may have moved, and again
  // when the window changes size under an open menu.
  useEffect(() => {
    if (visible) {
      measureAnchor();
    }
  }, [measureAnchor, visible, windowSize.height, windowSize.width]);

  const position =
    anchor && menuSize
      ? placeMenu(
          anchor,
          menuSize,
          windowSize,
          placement,
          isRTLAt(anchorRef.current),
        )
      : undefined;
  // Never wider than the window, however narrow.
  const maxWidth = Math.min(MAX_WIDTH, windowSize.width - MARGIN * 2);
  const positioned = !!position;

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
        // The new layout can arrive after the new window size.
        onLayout={visible ? measureAnchor : undefined}
        ref={anchorRef}
        style={[baseStyles.anchor, styles?.anchor]}
        testID={`${testID}-anchor`}
      >
        {children}
      </View>
      {/* Not `statusBarTranslucent`: the anchor is measured in the app's own
          window, so the menu must draw in the same frame. On Android an
          edge-to-edge app's modal covers the status bar anyway, and in one
          that is not, the window and so the anchor start below it. */}
      <Modal
        animationType="none"
        onRequestClose={onDismiss}
        transparent
        visible={visible}
      >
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
              current && current.width === width && current.height === height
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
                      onKeyDown: (event: KeyEventLike) => {
                        // react-native-web presses a menu item on Enter, and
                        // on Space only a button.
                        pressOnSpace(
                          true,
                          item.disabled ? undefined : () => choose(item),
                        ).onKeyDown?.(event);
                        onKeyDown(index, event);
                      },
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
