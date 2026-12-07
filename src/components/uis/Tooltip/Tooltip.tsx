/**
 * @name Tooltip
 *
 * A short label that appears next to an element to say what it is or does.
 */
import React, {
  useEffect,
  useId,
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
import {Platform, StyleSheet, useWindowDimensions, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {physicalLeft} from '../../../utils/direction';
import {Typography} from '../Typography/Typography';

export type TooltipPlacement = 'top' | 'bottom';

type Styles = {
  container?: StyleProp<ViewStyle>;
  tooltip?: StyleProp<ViewStyle>;
  text?: StyleProp<TextStyle>;
};

export type TooltipProps = {
  testID?: string;
  /** What the tooltip says. Keep it to a few words. */
  text: string;
  /** The element the tooltip describes. */
  children: ReactNode;
  placement?: TooltipPlacement;
  /** Milliseconds the pointer rests on the element before it appears. */
  hoverDelay?: number;
  /** Milliseconds a touch is held before it appears. */
  longPressDelay?: number;
  /** Milliseconds it stays after a touch ends. */
  touchDuration?: number;
  style?: StyleProp<ViewStyle>;
  styles?: Styles;
};

// The bubble is centered in a box of this width, which keeps its text from
// wrapping at the width of a small anchor.
const MAX_WIDTH = 240;
const GAP = 6;
const WINDOW_MARGIN = 8;

/**
 * The horizontal offset of the tooltip box from its anchor: the bubble is
 * centered on the anchor, then moved as far as needed to stay in the window.
 */
export function tooltipOffset(
  anchorX: number,
  anchorWidth: number,
  windowWidth: number,
  bubbleWidth: number = MAX_WIDTH,
): number {
  const centered = (anchorWidth - MAX_WIDTH) / 2;
  // The bubble sits in the middle of the box.
  const bubbleLeft = anchorX + centered + (MAX_WIDTH - bubbleWidth) / 2;
  const min = WINDOW_MARGIN;
  const max = Math.max(min, windowWidth - WINDOW_MARGIN - bubbleWidth);

  return centered + Math.min(max, Math.max(min, bubbleLeft)) - bubbleLeft;
}

export function Tooltip({
  testID = 'tooltip',
  text,
  children,
  placement = 'top',
  hoverDelay = 300,
  longPressDelay = 500,
  touchDuration = 1500,
  style,
  styles,
}: TooltipProps): ReactElement {
  const {theme} = useTheme();
  const {width: windowWidth} = useWindowDimensions();
  const id = useId();
  const anchorRef = useRef<ViewType>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [visible, setVisible] = useState(false);
  const [anchor, setAnchor] = useState({x: 0, width: 0});
  const [bubbleWidth, setBubbleWidth] = useState(MAX_WIDTH);

  const cancel = (): void => {
    clearTimeout(timer.current);
    timer.current = undefined;
  };

  const show = (): void => {
    cancel();
    // The anchor may have moved since the last time.
    anchorRef.current?.measureInWindow((x, _y, width) => {
      setAnchor({x, width});
    });
    setVisible(true);
  };

  const hide = (): void => {
    cancel();
    setVisible(false);
  };

  const after = (delay: number, action: () => void): void => {
    cancel();
    timer.current = setTimeout(action, delay);
  };

  useEffect(() => cancel, []);

  const interaction =
    Platform.OS === 'web'
      ? {
          onPointerEnter: () => after(hoverDelay, show),
          onPointerLeave: hide,
          // Focus events bubble from the element inside.
          onFocus: show,
          onBlur: hide,
          onKeyDown: (event: {key: string}) => {
            if (event.key === 'Escape') {
              hide();
            }
          },
        }
      : {
          // Raw touch events reach this view even when the element inside
          // handles the press itself.
          onTouchStart: () => after(longPressDelay, show),
          onTouchEnd: () => (visible ? after(touchDuration, hide) : cancel()),
          onTouchCancel: hide,
        };

  return (
    <View
      aria-describedby={visible ? id : undefined}
      collapsable={false}
      ref={anchorRef}
      style={[
        baseStyles.container,
        // Above the siblings it may overlap.
        visible && baseStyles.raised,
        style,
        styles?.container,
      ]}
      testID={`${testID}-anchor`}
      {...interaction}
    >
      {children}
      {visible ? (
        <View
          pointerEvents="none"
          style={[
            baseStyles.box,
            placement === 'top'
              ? {bottom: '100%', paddingBottom: GAP}
              : {top: '100%', paddingTop: GAP},
            // A measured offset from the left edge, kept in RTL layouts.
            physicalLeft(
              tooltipOffset(anchor.x, anchor.width, windowWidth, bubbleWidth),
            ),
          ]}
          testID={`${testID}-box`}
        >
          <View
            // The element inside carries its own label for screen readers on
            // native; on the web the tooltip describes it.
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            nativeID={id}
            onLayout={(event) => setBubbleWidth(event.nativeEvent.layout.width)}
            role="tooltip"
            style={[
              baseStyles.tooltip,
              {backgroundColor: theme.text.basic},
              styles?.tooltip,
            ]}
            testID={testID}
          >
            <Typography.Body4
              style={[{color: theme.bg.basic}, baseStyles.text, styles?.text]}
            >
              {text}
            </Typography.Body4>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
  },
  raised: {
    zIndex: 1,
  },
  box: {
    alignItems: 'center',
    position: 'absolute',
    width: MAX_WIDTH,
  },
  tooltip: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  text: {
    textAlign: 'center',
  },
});

export default Tooltip;
