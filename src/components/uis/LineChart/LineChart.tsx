import React, {useMemo, useState, type ReactElement} from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import {useTheme} from '../../../providers/ThemeProvider';
import {physicalLeft} from '../../../utils/direction';

export type LineChartDatum = {
  /**
   * A unique id for the point. `selectedKey` refers to it.
   */
  key: string;
  /**
   * The amount the point stands for. The vertical scale always includes
   * zero. A value that is not finite counts as zero: it is drawn at zero,
   * and `formatValue` receives zero for it.
   */
  value: number;
  /**
   * Drawn below the point on the horizontal axis, such as a day or a month.
   * It is also read with the value by a screen reader.
   */
  label: string;
  /**
   * Names the point for a screen reader in place of the label and the
   * formatted value. It is used only when the points can be pressed, that
   * is, when `onSelect` is given.
   */
  accessibilityLabel?: string;
};

export type LineChartPalette = {
  /** The line, and the outline of every point. */
  line: string;
  /** The fill of a point that is not selected. */
  point: string;
  /** The fill of the selected point. */
  selectedPoint: string;
  /** The dashed horizontal grid lines. */
  grid: string;
  /** The labels below the points, and the text of the empty chart. */
  label: string;
  /** The box that shows the value of the selected point. */
  tooltipBackground: string;
  /** The value inside that box. */
  tooltipText: string;
};

export type LineChartStyles = {
  /** The outer view. `style` is applied after it. */
  container?: StyleProp<ViewStyle>;
  /** The view that fills the container and holds the drawing. */
  chart?: StyleProp<ViewStyle>;
};

export type LineChartProps = {
  /**
   * The points from left to right, spread evenly over the width. An empty
   * list shows `emptyLabel`.
   */
  data: readonly LineChartDatum[];
  /**
   * The `key` of the point to highlight. That point is drawn larger and its
   * formatted value shows in a box above it. Leave it undefined for no
   * selection.
   */
  selectedKey?: string;
  /**
   * Makes every point pressable and is called with the pressed point and
   * its position. The chart keeps no selection of its own: set `selectedKey`
   * from it. Without it the chart is one image that cannot be pressed.
   */
  onSelect?: (datum: LineChartDatum, index: number) => void;
  /**
   * Turns a value into the text of the tooltip and of what a screen reader
   * reads, for example to add a currency or a unit. Without it the plain
   * number is used. It never receives a value that is not finite.
   */
  formatValue?: (value: number) => string;
  /**
   * Colors for the parts you name: `line`, `point`, `selectedPoint`, `grid`,
   * `label`, `tooltipBackground` and `tooltipText`. The others keep the
   * colors of the theme.
   */
  palette?: Partial<LineChartPalette>;
  /**
   * The default height: 220 points for `regular`, 160 for `compact`. A
   * height in `style` replaces it.
   */
  variant?: 'compact' | 'regular';
  /** Set it to false to hide the four dashed horizontal lines. */
  showGrid?: boolean;
  /**
   * Shown in the middle of the chart, and read by a screen reader, while
   * `data` is empty. The default is the English "No data".
   */
  emptyLabel?: string;
  /**
   * Names the chart for assistive technology. Without it the name is every
   * label with its formatted value, or `emptyLabel` when there is no data.
   * With `onSelect` the name is read before the point buttons.
   */
  accessibilityLabel?: string;
  /**
   * Style of the outer view, applied after `styles.container`. The chart
   * stretches to the width of its parent and redraws to the size it gets.
   */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container` and `chart`. */
  styles?: LineChartStyles;
  /**
   * Identifies the chart in tests. The parts derive theirs from it:
   * `line-chart-drawing` for the view that holds the drawing,
   * `line-chart-tooltip`, `line-chart-empty`, and `line-chart-point-0` for
   * the pressable area of the first point.
   */
  testID?: string;
};

type ChartPoint = LineChartDatum & {x: number; y: number; index: number};

const DEFAULT_WIDTH = 320;
const REGULAR_HEIGHT = 220;
const COMPACT_HEIGHT = 160;
const HORIZONTAL_INSET = 20;
const TOP_INSET = 30;
const BOTTOM_INSET = 30;

function safeNumber(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

const FULL_WIDTH =
  /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;

function estimateTextWidth(text: string): number {
  let width = 0;
  for (const glyph of text) width += FULL_WIDTH.test(glyph) ? 11 : 7;
  return width;
}

const LABEL_GAP = 2;

/**
 * The width of an axis label at its 10pt size. Dates and times are the most
 * common labels and stand close together, so digits and the marks between
 * them are measured apart from letters.
 */
function estimateLabelWidth(text: string): number {
  let width = 0;

  for (const glyph of text) {
    if (FULL_WIDTH.test(glyph)) width += 10;
    else if (/[\s.,:;/|'!()ijlI-]/.test(glyph)) width += 3;
    else if (/[MW%@]/.test(glyph)) width += 9;
    else if (/[A-Z]/.test(glyph)) width += 7;
    else if (/[a-z\d]/.test(glyph)) width += 5.6;
    else width += 7;
  }

  return width;
}

type PlacedLabel = {index: number; left: number; right: number; x: number};

/**
 * The points whose label is drawn, with the middle of the label. Labels that
 * would run into each other are left out at an even interval, and the label of
 * the selected point is always kept. An empty label takes no room. A label at either end moves inward until
 * it is inside the chart.
 */
function placeLabels(
  points: readonly ChartPoint[],
  width: number,
  selectedIndex: number | undefined,
): Map<number, number> {
  const all = points
    .filter((point) => point.label.trim() !== '')
    .map<PlacedLabel>((point) => {
      const half = estimateLabelWidth(point.label) / 2;
      const x = Math.max(half, Math.min(point.x, width - half));

      return {index: point.index, left: x - half, right: x + half, x};
    });
  const overlaps = (a: PlacedLabel, b: PlacedLabel): boolean =>
    a.left < b.right + LABEL_GAP && b.left < a.right + LABEL_GAP;
  const collides = (step: number): boolean => {
    for (let at = step; at < all.length; at += step) {
      if (overlaps(all[at - step], all[at])) return true;
    }

    return false;
  };
  let step = 1;

  while (step < all.length && collides(step)) step += 1;

  let shown = all.filter((_, at) => at % step === 0);
  const selected = all.find((label) => label.index === selectedIndex);

  if (selected && !shown.includes(selected)) {
    shown = [...shown.filter((label) => !overlaps(label, selected)), selected];
  }

  return new Map(shown.map((label) => [label.index, label.x]));
}

// Each target reaches halfway to its neighbours, so a tap selects the
// nearest point rather than an equal-width column.
function targetSlot(
  points: readonly ChartPoint[],
  index: number,
  width: number,
): {left: number; width: number} {
  const point = points[index];
  const previous = points[index - 1];
  const next = points[index + 1];
  if (!point) return {left: 0, width: 0};
  const left = previous ? (previous.x + point.x) / 2 : 0;
  const right = next ? (point.x + next.x) / 2 : width;
  return {left, width: Math.max(0, right - left)};
}

function makePath(points: readonly ChartPoint[]): string {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
}

export function LineChart({
  data,
  selectedKey,
  onSelect,
  formatValue = String,
  palette,
  variant = 'regular',
  showGrid = true,
  emptyLabel = 'No data',
  accessibilityLabel,
  style,
  styles,
  testID = 'line-chart',
}: LineChartProps): ReactElement {
  const {theme} = useTheme();
  const defaultHeight = variant === 'compact' ? COMPACT_HEIGHT : REGULAR_HEIGHT;
  const [frame, setFrame] = useState({
    height: defaultHeight,
    width: DEFAULT_WIDTH,
  });
  const colors: LineChartPalette = {
    line: palette?.line ?? theme.role.success,
    point: palette?.point ?? theme.bg.basic,
    selectedPoint: palette?.selectedPoint ?? theme.role.success,
    grid: palette?.grid ?? theme.role.border,
    label: palette?.label ?? theme.text.label,
    tooltipBackground: palette?.tooltipBackground ?? theme.role.primary,
    tooltipText: palette?.tooltipText ?? theme.text.contrast,
  };
  const points = useMemo(() => {
    if (data.length === 0) return [];
    const values = data.map((datum) => safeNumber(datum.value));
    const minimum = Math.min(0, ...values);
    const maximum = Math.max(0, ...values);
    // An all-zero series sits on the baseline, not on the top edge.
    const top = maximum === minimum ? minimum + 1 : maximum;
    const range = top - minimum;
    const innerWidth = Math.max(1, frame.width - HORIZONTAL_INSET * 2);
    const innerHeight = Math.max(1, frame.height - TOP_INSET - BOTTOM_INSET);

    return data.map<ChartPoint>((datum, index) => {
      // The same sanitized value is drawn, shown in the tooltip and read.
      const value = safeNumber(datum.value);

      return {
        ...datum,
        value,
        index,
        x:
          HORIZONTAL_INSET +
          (data.length === 1
            ? innerWidth / 2
            : (innerWidth * index) / (data.length - 1)),
        y: TOP_INSET + ((top - value) / range) * innerHeight,
      };
    });
  }, [data, frame.height, frame.width]);
  const selectedPoint = points.find((point) => point.key === selectedKey);
  const labels = useMemo(
    () => placeLabels(points, frame.width, selectedPoint?.index),
    [frame.width, points, selectedPoint?.index],
  );
  const tooltipText = selectedPoint ? formatValue(selectedPoint.value) : '';
  // SVG text cannot be measured before paint. At 11pt semibold a Latin glyph
  // or digit needs about 7pt and a full-width CJK glyph about 11pt; the
  // tooltip never grows past the frame.
  const tooltipWidth = Math.min(
    Math.max(88, estimateTextWidth(tooltipText) + 24),
    Math.max(88, frame.width - 8),
  );
  const tooltipX = selectedPoint
    ? Math.max(
        4,
        Math.min(
          selectedPoint.x - tooltipWidth / 2,
          frame.width - tooltipWidth - 4,
        ),
      )
    : 0;
  // Points are interactive only with `onSelect`; a read-only chart is one
  // image, and interactive point buttons must not nest inside an image.
  const interactive = onSelect !== undefined;
  const summary =
    accessibilityLabel ??
    (points.length === 0
      ? emptyLabel
      : points
          .map((point) => `${point.label}: ${formatValue(point.value)}`)
          .join(', '));
  const targets = interactive
    ? points.map((point, index) => ({
        point,
        slot: targetSlot(points, index, frame.width),
      }))
    : [];
  // The web reads the name of a group. iOS never reads a view that is not an
  // accessibility element, and the container cannot be one without hiding
  // the point buttons inside it. So on iOS and Android the drawing is an
  // image that carries the name, in front of the buttons and beside them.
  const namedDrawing = interactive && Platform.OS !== 'web';
  const onLayout = ({nativeEvent}: LayoutChangeEvent): void => {
    const {height, width} = nativeEvent.layout;
    if (height > 0 && width > 0) setFrame({height, width});
  };

  return (
    <View
      accessibilityLabel={namedDrawing ? undefined : summary}
      accessible={!interactive}
      onLayout={onLayout}
      role={interactive ? 'group' : 'img'}
      style={[
        componentStyles.container,
        {height: defaultHeight},
        styles?.container,
        style,
      ]}
      testID={testID}
    >
      <View
        {...(namedDrawing
          ? {accessible: true, accessibilityLabel: summary, role: 'img'}
          : null)}
        style={[StyleSheet.absoluteFill, styles?.chart]}
        testID={`${testID}-drawing`}
      >
        <Svg height="100%" width="100%">
          {showGrid
            ? [0, 1, 2, 3].map((index) => {
                const y =
                  TOP_INSET +
                  ((frame.height - TOP_INSET - BOTTOM_INSET) * index) / 3;
                return (
                  <Line
                    key={`grid-${index}`}
                    stroke={colors.grid}
                    strokeDasharray="3 4"
                    strokeWidth={StyleSheet.hairlineWidth}
                    x1={HORIZONTAL_INSET}
                    x2={frame.width - HORIZONTAL_INSET}
                    y1={y}
                    y2={y}
                  />
                );
              })
            : null}
          {points.length > 1 ? (
            <Path
              d={makePath(points)}
              fill="none"
              stroke={colors.line}
              strokeLinejoin="round"
              strokeWidth={2.5}
            />
          ) : null}
          {points.map((point) => {
            const selected = point.key === selectedKey;
            return (
              <G key={point.key}>
                <Circle
                  cx={point.x}
                  cy={point.y}
                  fill={selected ? colors.selectedPoint : colors.point}
                  r={selected ? 5 : 3.5}
                  stroke={colors.line}
                  strokeWidth={2}
                />
                {labels.has(point.index) ? (
                  <SvgText
                    fill={colors.label}
                    fontSize={10}
                    textAnchor="middle"
                    x={labels.get(point.index)}
                    y={frame.height - 8}
                  >
                    {point.label}
                  </SvgText>
                ) : null}
              </G>
            );
          })}
          {selectedPoint ? (
            <G>
              <Rect
                fill={colors.tooltipBackground}
                height={26}
                rx={6}
                testID={`${testID}-tooltip`}
                width={tooltipWidth}
                x={tooltipX}
                y={Math.max(2, selectedPoint.y - 36)}
              />
              <SvgText
                fill={colors.tooltipText}
                fontSize={11}
                fontWeight="600"
                textAnchor="middle"
                x={tooltipX + tooltipWidth / 2}
                y={Math.max(19, selectedPoint.y - 19)}
              >
                {tooltipText}
              </SvgText>
            </G>
          ) : null}
          {points.length === 0 ? (
            <SvgText
              fill={colors.label}
              fontSize={13}
              textAnchor="middle"
              testID={`${testID}-empty`}
              x={frame.width / 2}
              y={frame.height / 2}
            >
              {emptyLabel}
            </SvgText>
          ) : null}
        </Svg>
      </View>
      {targets.map(({point, slot}) => (
        <Pressable
          accessibilityLabel={
            point.accessibilityLabel ??
            `${point.label}: ${formatValue(point.value)}`
          }
          accessibilityRole="button"
          accessibilityState={{selected: point.key === selectedKey}}
          // react-native-web does not map accessibilityState.
          {...(Platform.OS === 'web'
            ? {'aria-pressed': point.key === selectedKey}
            : null)}
          key={`target-${point.key}`}
          onPress={() => {
            const datum = data[point.index];
            if (datum) onSelect?.(datum, point.index);
          }}
          style={[
            componentStyles.target,
            {width: slot.width, ...physicalLeft(slot.left)},
          ]}
          testID={`${testID}-point-${point.index}`}
        />
      ))}
    </View>
  );
}

const componentStyles = StyleSheet.create({
  container: {alignSelf: 'stretch', minWidth: 1},
  target: {bottom: 0, position: 'absolute', top: 0},
});
