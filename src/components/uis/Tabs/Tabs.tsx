/**
 * @name Tabs
 *
 * A row of tabs that switches between views of the same context. Tabs is the
 * tab bar only: render the view for `selectedValue` below it.
 */
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
} from 'react';
import type {
  LayoutChangeEvent,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import {useSizedByContent} from '../../../hooks/useSizedByContent';
import {useTheme} from '../../../providers/ThemeProvider';
import {onSurfaceColor} from '../../../utils/theme';
import {isRTLAt, physicalLeft} from '../../../utils/direction';
import {keyOf, pressOnSpace, type KeyEventLike} from '../../../utils/keyboard';
import {useReduceMotion} from '../Calendar/useCalendarState';
import {Typography} from '../Typography/Typography';
import {nextEnabledIndex} from './utils';

/** The theme color role of the selected tab and of the indicator. */
export type TabsColor =
  'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
/** `fixed` shares the width between the tabs, `scrollable` lets them scroll. */
export type TabsLayout = 'fixed' | 'scrollable';

export type TabsItem<T extends string | number = string | number> = {
  /**
   * What `onValueChange` reports when this tab is chosen. It must be unique
   * in the list, and it ends the test id of the tab.
   */
  value: T;
  /** The label of the tab, on one line. It is also its accessible name. */
  text: string;
  /** An icon before the text. */
  startElement?: ReactElement;
  /**
   * Dims the tab and stops it from being chosen. The arrow keys skip it on
   * the web.
   */
  disabled?: boolean;
};

type Styles = {
  /** The bar with the line under it. Applied after `style`. */
  container?: StyleProp<ViewStyle>;
  /** The pressable area of each tab. */
  tab?: StyleProp<ViewStyle>;
  /** The text of each tab. */
  text?: StyleProp<TextStyle>;
  /** The line that slides under the selected tab. */
  indicator?: StyleProp<ViewStyle>;
};

export type TabsProps<T extends string | number = string | number> = {
  /**
   * Identifies the bar in tests, `tabs` unless set. Each tab and the
   * indicator derive theirs from it: `tabs-tab-overview`, `tabs-indicator`.
   */
  testID?: string;
  /** The tabs, in the order the bar shows them. */
  values: TabsItem<T>[];
  /**
   * The `value` of the tab shown as selected. Tabs keeps no selection of its
   * own: update this in `onValueChange`.
   */
  selectedValue: T;
  /**
   * Called with the `value` of the tab the user pressed, or moved to with the
   * arrow keys on the web. Pressing the selected tab calls it again.
   */
  onValueChange?: (value: T) => void;
  /**
   * `fixed` shares the width equally between the tabs; in a parent that is
   * only as wide as its content, each tab is as wide as its text.
   * `scrollable` sizes each tab to its text and scrolls sideways when they
   * do not fit.
   */
  layout?: TabsLayout;
  /** The color of the selected tab and of the indicator. */
  color?: TabsColor;
  /** Names the set of tabs for assistive technology. */
  accessibilityLabel?: string;
  /** Style of the outer view. `styles.container` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `tab`, `text` and `indicator`. */
  styles?: Styles;
};

type TabLayout = {x: number; width: number};

const INDICATOR_HEIGHT = 2;
const MOVE_MS = 200;

export function Tabs<T extends string | number = string | number>({
  testID = 'tabs',
  values,
  selectedValue,
  onValueChange,
  layout = 'fixed',
  color = 'primary',
  accessibilityLabel,
  style,
  styles,
}: TabsProps<T>): ReactElement {
  const {theme} = useTheme();
  const reduceMotion = useReduceMotion();
  const [layouts, setLayouts] = useState<Record<string, TabLayout>>({});
  const [viewportWidth, setViewportWidth] = useState(0);
  // Set once the label of a fixed tab is measured with no room.
  const [sizedByContentStyle, reportLabelRoom] = useSizedByContent();
  const tabRefs = useRef<Record<string, ComponentRef<typeof View> | null>>({});
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const position = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);

  // The selected tab's text and indicator sit on the page.
  const activeColor = onSurfaceColor(theme, color);
  const selectedLayout = layouts[String(selectedValue)];

  // Slide the indicator under the selected tab once its position is known.
  useEffect(() => {
    if (!selectedLayout) {
      return;
    }

    const center = selectedLayout.x + selectedLayout.width / 2;

    if (!placed.current || reduceMotion) {
      // The first placement must not sweep in from the edge.
      position.setValue(center);
      scale.setValue(selectedLayout.width);
      placed.current = true;

      return;
    }

    const options = {
      duration: MOVE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    };
    const move = Animated.parallel([
      Animated.timing(position, {toValue: center, ...options}),
      Animated.timing(scale, {toValue: selectedLayout.width, ...options}),
    ]);

    move.start();

    return () => move.stop();
  }, [position, reduceMotion, scale, selectedLayout]);

  // Keep the selected tab in view when the tabs scroll.
  useEffect(() => {
    if (layout !== 'scrollable' || !selectedLayout || viewportWidth === 0) {
      return;
    }

    scrollRef.current?.scrollTo({
      x: Math.max(
        0,
        selectedLayout.x - (viewportWidth - selectedLayout.width) / 2,
      ),
      animated: !reduceMotion,
    });
  }, [layout, reduceMotion, selectedLayout, viewportWidth]);

  const onTabLayout = useCallback(
    (value: T, event: LayoutChangeEvent): void => {
      const {x, width} = event.nativeEvent.layout;

      setLayouts((current) => {
        const known = current[String(value)];

        return known && known.x === x && known.width === width
          ? current
          : {...current, [String(value)]: {x, width}};
      });
    },
    [],
  );

  const select = (index: number): void => {
    const item = values[index];

    if (!item || item.disabled) {
      return;
    }

    onValueChange?.(item.value);
    // On the web, focus follows selection, as the ARIA tabs pattern expects.
    (
      tabRefs.current[String(item.value)] as {focus?: () => void} | null
    )?.focus?.();
  };

  const onKeyDown = (index: number, event: KeyEventLike): void => {
    // A tab that is focused and not selected takes Space, like a button.
    pressOnSpace(true, () => select(index)).onKeyDown?.(event);

    const key = keyOf(event);
    const rtl = isRTLAt(event.currentTarget);
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    const target =
      key === forward
        ? nextEnabledIndex(values, index, 1)
        : key === backward
          ? nextEnabledIndex(values, index, -1)
          : key === 'Home'
            ? nextEnabledIndex(values, -1, 1)
            : key === 'End'
              ? nextEnabledIndex(values, values.length, -1)
              : undefined;

    if (target === undefined) {
      return;
    }

    event.preventDefault?.();
    select(target);
  };

  // Only one tab is in the tab order, and arrows reach the rest. It is the
  // selected tab, or the first one that can be pressed when the selection is
  // disabled or matches no tab.
  const selectedIndex = values.findIndex(
    (item) => item.value === selectedValue && !item.disabled,
  );
  const tabStop =
    selectedIndex === -1 ? nextEnabledIndex(values, -1, 1) : selectedIndex;

  const onLabelLayout = (event: LayoutChangeEvent): void =>
    reportLabelRoom(event.nativeEvent.layout.width);

  const tabs = values.map((item, index) => {
    const selected = item.value === selectedValue;
    const disabled = !!item.disabled;

    return (
      <Pressable
        accessibilityLabel={item.text}
        accessibilityRole="tab"
        accessibilityState={{selected, disabled}}
        aria-selected={selected}
        disabled={disabled}
        key={String(item.value)}
        onLayout={(event) => onTabLayout(item.value, event)}
        onPress={() => select(index)}
        ref={(node) => {
          tabRefs.current[String(item.value)] = node;
        }}
        style={({pressed}) => [
          baseStyles.tab,
          layout === 'fixed' && baseStyles.fixedTab,
          layout === 'fixed' && sizedByContentStyle,
          // Until the tab has been measured, it underlines itself.
          selected &&
            !selectedLayout && {
              borderBottomColor: activeColor,
            },
          {opacity: pressed ? 0.6 : 1},
          styles?.tab,
        ]}
        tabIndex={index === tabStop ? 0 : -1}
        testID={`${testID}-tab-${item.value}`}
        {...(Platform.OS === 'web'
          ? {
              onKeyDown: (event: KeyEventLike) => onKeyDown(index, event),
            }
          : null)}
      >
        {item.startElement}
        <Typography.Body2
          numberOfLines={1}
          onLayout={layout === 'fixed' ? onLabelLayout : undefined}
          style={[
            {
              color: disabled
                ? theme.text.disabled
                : selected
                  ? activeColor
                  : theme.text.placeholder,
            },
            styles?.text,
          ]}
        >
          {item.text}
        </Typography.Body2>
      </Pressable>
    );
  });

  const indicator = selectedLayout ? (
    <Animated.View
      pointerEvents="none"
      style={[
        baseStyles.indicator,
        // One point wide and centered on the left edge, so scaleX is the
        // width and translateX the center of the selected tab. Tab positions
        // are measured from the left in every layout direction.
        physicalLeft(-0.5),
        {
          backgroundColor: activeColor,
          transform: [{translateX: position}, {scaleX: scale}],
        },
        styles?.indicator,
      ]}
      testID={`${testID}-indicator`}
    />
  ) : null;

  const containerStyle = [
    baseStyles.container,
    {borderBottomColor: theme.role.border},
    style,
    styles?.container,
  ];

  if (layout === 'scrollable') {
    return (
      <View
        onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
        style={containerStyle}
        testID={testID}
      >
        <ScrollView
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="tablist"
          horizontal
          keyboardShouldPersistTaps="handled"
          ref={scrollRef}
          showsHorizontalScrollIndicator={false}
          testID={`${testID}-list`}
        >
          {tabs}
          {indicator}
        </ScrollView>
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="tablist"
      style={[containerStyle, baseStyles.row]}
      testID={testID}
    >
      {tabs}
      {indicator}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
  },
  tab: {
    alignItems: 'center',
    borderBottomColor: 'transparent',
    borderBottomWidth: INDICATOR_HEIGHT,
    columnGap: 6,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
  },
  fixedTab: {
    flex: 1,
  },
  indicator: {
    bottom: 0,
    height: INDICATOR_HEIGHT,
    position: 'absolute',
    width: 1,
  },
});

export default Tabs;
