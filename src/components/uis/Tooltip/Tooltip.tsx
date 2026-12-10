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
  type ComponentRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {Platform, StyleSheet, useWindowDimensions, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {physicalLeft} from '../../../utils/direction';
import {keyOf, type KeyEventLike} from '../../../utils/keyboard';
import {Typography} from '../Typography/Typography';
import {MAX_WIDTH, tooltipOffset} from './utils';

export type TooltipPlacement = 'top' | 'bottom';

type Styles = {
  /**
   * The wrapper around the element, which the tooltip is positioned from. It
   * does not stretch: it has `alignSelf: 'flex-start'`.
   */
  container?: StyleProp<ViewStyle>;
  /** The bubble. */
  tooltip?: StyleProp<ViewStyle>;
  /** The text in the bubble. */
  text?: StyleProp<TextStyle>;
};

export type TooltipProps = {
  /**
   * Identifies the bubble in tests. The wrapper around the element and the
   * box that positions the bubble derive theirs from it: `tooltip-anchor`,
   * `tooltip-box`.
   */
  testID?: string;
  /** What the tooltip says. Keep it to a few words. */
  text: string;
  /**
   * The element the tooltip describes. On the web, while the tooltip shows,
   * the element inside that has keyboard focus, or else the first one that
   * can take it, points at the tooltip with `aria-describedby`. A disabled
   * control, a hidden field and an element with `tabIndex={-1}` are passed
   * over, and the description moves when focus moves to another element
   * inside.
   */
  children: ReactNode;
  /**
   * Whether the tooltip appears above or below the element. It stays on that
   * side even when there is no room there; sideways it moves to stay inside
   * the window.
   */
  placement?: TooltipPlacement;
  /**
   * Milliseconds the pointer rests on the element before it appears. Web
   * only; keyboard focus shows it at once.
   */
  hoverDelay?: number;
  /**
   * Milliseconds a touch is held before it appears, on iOS, Android and a
   * touch screen on the web.
   */
  longPressDelay?: number;
  /**
   * Milliseconds it stays after a touch ends, on iOS, Android and a touch
   * screen on the web.
   */
  touchDuration?: number;
  /**
   * Style of the wrapper around the element. `styles.container` is applied
   * after it.
   */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `tooltip` and `text`. */
  styles?: Styles;
};

const GAP = 6;

/** What the tooltip needs of a DOM element. The project has no DOM types. */
type DomElement = {
  getAttribute?: (name: string) => string | null;
  querySelector?: (selector: string) => DomElement | null;
  removeAttribute?: (name: string) => void;
  setAttribute?: (name: string, value: string) => void;
};

// A disabled control, a hidden field and an element taken out of the tab
// order match the list below and still cannot take keyboard focus.
const NOT_FOCUSABLE =
  ':not(:disabled):not([type="hidden"]):not([tabindex="-1"])';
const FOCUSABLE = [
  'button',
  'a[href]',
  'input',
  'select',
  'textarea',
  '[tabindex]',
]
  .map((selector) => selector + NOT_FOCUSABLE)
  .join(', ');
const DESCRIBED_BY = 'aria-describedby';

/**
 * The element a screen reader reads the tooltip with: the one inside the
 * wrapper that has focus, or the first that can take it, or the wrapper.
 */
function describedElement(wrapper: object | null): DomElement | null {
  const element: DomElement | null = wrapper;

  return (
    element?.querySelector?.(':focus') ??
    element?.querySelector?.(FOCUSABLE) ??
    element
  );
}

/** The ids `aria-describedby` lists on the element now. */
function descriptionIds(element: DomElement): string[] {
  return (element.getAttribute?.(DESCRIBED_BY) ?? '')
    .split(/\s+/)
    .filter(Boolean);
}

type PointerEventLike = {nativeEvent?: {pointerType?: string}};

function isTouch(event: PointerEventLike | undefined): boolean {
  return event?.nativeEvent?.pointerType === 'touch';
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
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  // The element that points at the bubble with `aria-describedby`.
  const described = useRef<DomElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [visible, setVisible] = useState(false);
  const [anchor, setAnchor] = useState({x: 0, width: 0});
  // A measured height, not `100%`: React Native 0.88 resolves a percentage
  // offset of an absolute child against the wrapping row, not this view.
  const [anchorHeight, setAnchorHeight] = useState(0);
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

  // Takes this tooltip out of the element's description. The attribute is
  // read now, not when the tooltip appeared: the element may have changed
  // its own description since, and every other id stays.
  const undescribe = (): void => {
    const element = described.current;

    described.current = null;

    if (!element) {
      return;
    }

    const others = descriptionIds(element).filter((other) => other !== id);

    if (others.length > 0) {
      element.setAttribute?.(DESCRIBED_BY, others.join(' '));
    } else {
      element.removeAttribute?.(DESCRIBED_BY);
    }
  };

  // Points the element that has focus, or else the first that can take it,
  // at the bubble, and no other element.
  const describe = (): void => {
    const element = describedElement(anchorRef.current);

    if (!element || element === described.current) {
      return;
    }

    undescribe();
    element.setAttribute?.(
      DESCRIBED_BY,
      [...descriptionIds(element), id].join(' '),
    );
    described.current = element;
  };

  // On the web the tooltip describes the element that takes focus. The
  // wrapper is not that element, and a component inside need not pass an
  // `aria-describedby` prop on, so the attribute is set on the element.
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) {
      return;
    }

    describe();

    return undescribe;
  }, [id, visible]);

  const interaction =
    Platform.OS === 'web'
      ? {
          // A finger has no hover. On a touch screen the tooltip shows on a
          // long press and stays for `touchDuration` after the finger
          // lifts, as on iOS and Android.
          onPointerEnter: (event?: PointerEventLike) => {
            if (!isTouch(event)) {
              after(hoverDelay, show);
            }
          },
          onPointerLeave: (event?: PointerEventLike) => {
            if (!isTouch(event)) {
              hide();
            }
          },
          onPointerDown: (event?: PointerEventLike) => {
            if (isTouch(event)) {
              after(longPressDelay, show);
            }
          },
          onPointerUp: (event?: PointerEventLike) => {
            if (isTouch(event)) {
              if (visible) {
                after(touchDuration, hide);
              } else {
                cancel();
              }
            }
          },
          onPointerCancel: (event?: PointerEventLike) => {
            if (isTouch(event)) {
              hide();
            }
          },
          // Focus events bubble from the element inside.
          onFocus: () => {
            show();
            // The pointer may be showing the tooltip already, for the first
            // element inside. The description follows the focus.
            if (visible) {
              describe();
            }
          },
          onBlur: hide,
          onKeyDown: (event: KeyEventLike) => {
            if (keyOf(event) === 'Escape') {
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
      collapsable={false}
      onLayout={(event) => setAnchorHeight(event.nativeEvent.layout.height)}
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
              ? {bottom: anchorHeight, paddingBottom: GAP}
              : {top: anchorHeight, paddingTop: GAP},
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
