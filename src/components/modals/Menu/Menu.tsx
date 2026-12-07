/**
 * @name Menu
 *
 * A short list of actions that opens next to the element that triggers it.
 */
import React, {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {
  StyleProp,
  TextStyle,
  View as ViewType,
  ViewStyle,
} from 'react-native';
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
import {useReduceMotion} from '../../uis/Calendar/useCalendarState';
import {Typography} from '../../uis/Typography/Typography';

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

type Rect = {x: number; y: number; width: number; height: number};
type Size = {width: number; height: number};

const FADE_MS = 120;
// Space kept between the menu and the window edges, and the anchor.
const MARGIN = 8;
const GAP = 4;
const MIN_WIDTH = 160;
const MAX_WIDTH = 280;

/** Where the menu goes: next to the anchor, inside the window. */
export function placeMenu(
  anchor: Rect,
  menu: Size,
  window: Size,
  placement: MenuPlacement,
  isRTL: boolean,
): {left: number; top: number} {
  const [side, align] = placement.split('-');
  const clamp = (value: number, max: number): number =>
    Math.max(MARGIN, Math.min(value, max));

  // "start" is the left edge, except in right-to-left layouts.
  const alignLeft = (align === 'start') !== isRTL;
  const left = clamp(
    alignLeft ? anchor.x : anchor.x + anchor.width - menu.width,
    window.width - menu.width - MARGIN,
  );

  const below = anchor.y + anchor.height + GAP;
  const above = anchor.y - GAP - menu.height;
  const fitsBelow = below + menu.height <= window.height - MARGIN;
  const fitsAbove = above >= MARGIN;
  const preferred = side === 'bottom' ? below : above;
  const fits = side === 'bottom' ? fitsBelow : fitsAbove;
  const otherFits = side === 'bottom' ? fitsAbove : fitsBelow;
  const other = side === 'bottom' ? above : below;

  return {
    left,
    top: clamp(
      fits || !otherFits ? preferred : other,
      window.height - menu.height - MARGIN,
    ),
  };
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
  const anchorRef = useRef<ViewType>(null);
  const itemRefs = useRef<(ViewType | null)[]>([]);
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

  const onKeyDown = (
    index: number,
    event: {key: string; preventDefault: () => void},
  ): void => {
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
    const target = targets[event.key];

    if (target !== undefined) {
      event.preventDefault();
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
                      onKeyDown: (event: {
                        key: string;
                        preventDefault: () => void;
                      }) => onKeyDown(index, event),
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
