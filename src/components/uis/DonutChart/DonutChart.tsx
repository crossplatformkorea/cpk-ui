import React, {useMemo, type ReactElement, type ReactNode} from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';

export type DonutChartDatum = {
  /**
   * A unique id for the segment. It also names the segment in tests:
   * `donut-chart-segment-photos`.
   */
  key: string;
  /**
   * The amount the segment stands for. Each segment takes its share of the
   * sum of all values. A value that is zero, negative or not finite draws
   * no segment.
   */
  value: number;
  /** Fill color of the segment, as any color string SVG accepts. */
  color: string;
  /**
   * The name of the segment, for your own legend and for the sentence you
   * write in `accessibilityLabel`. It is optional: the chart neither draws
   * nor reads it.
   */
  label?: string;
};

export type DonutChartProps = {
  /** The segments, drawn clockwise in this order. */
  data: readonly DonutChartDatum[];
  /**
   * Read by a screen reader for the whole chart. The segments and the
   * `children` in the center are not read one by one, so put the values in
   * this sentence.
   */
  accessibilityLabel: string;
  /**
   * Shown in the center of the ring, such as a total. It is centered over
   * the hole and can extend past it.
   */
  children?: ReactNode;
  /**
   * Color of the full ring drawn when there is nothing to draw: `data` is
   * empty or no value is above zero. Without it the empty ring takes
   * `trackColor`.
   */
  emptyColor?: string;
  /**
   * The gap after each segment, in degrees. It is not used when one segment
   * fills the ring, and a negative value counts as zero.
   */
  gapDegrees?: number;
  /**
   * The radius of the hole as a share of the radius of the chart, from 0
   * to 1. A larger value makes a thinner ring; the ring is at least one
   * point thick.
   */
  innerRadiusRatio?: number;
  /** Width and height of the chart in points. The default is 218. */
  size?: number;
  /**
   * Where the first segment starts, in degrees clockwise from the top of
   * the ring.
   */
  startAngle?: number;
  /** Style of the outer view. It is applied after the size. */
  style?: StyleProp<ViewStyle>;
  /**
   * Identifies the chart in tests. The ring behind the segments is
   * `donut-chart-track` and each segment is `donut-chart-segment-<key>`.
   */
  testID?: string;
  /**
   * Color of the full ring drawn behind the segments. It shows in the gaps
   * between them, and when there is nothing to draw unless `emptyColor` is
   * given. Without it the ring is transparent.
   */
  trackColor?: string;
};

type Arc = DonutChartDatum & {
  endAngle: number;
  startAngle: number;
};

const DEFAULT_SIZE = 218;
const FULL_CIRCLE = 360;

function pointOnCircle(
  center: number,
  radius: number,
  angleDegrees: number,
): {x: number; y: number} {
  const radians = ((angleDegrees - 90) * Math.PI) / 180;
  return {
    x: center + radius * Math.cos(radians),
    y: center + radius * Math.sin(radians),
  };
}

function arcPath(
  center: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = pointOnCircle(center, outerRadius, startAngle);
  const outerEnd = pointOnCircle(center, outerRadius, endAngle);
  const innerEnd = pointOnCircle(center, innerRadius, endAngle);
  const innerStart = pointOnCircle(center, innerRadius, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    'Z',
  ].join(' ');
}

function normalizedArcs(
  data: readonly DonutChartDatum[],
  startAngle: number,
  gapDegrees: number,
): readonly Arc[] {
  const visible = data.filter(({value}) => Number.isFinite(value) && value > 0);
  const total = visible.reduce((sum, datum) => sum + datum.value, 0);
  if (total <= 0) return [];

  const gap =
    visible.length > 1 && Number.isFinite(gapDegrees)
      ? Math.max(0, gapDegrees)
      : 0;
  const sweep = Math.max(1, FULL_CIRCLE - gap * visible.length);
  let cursor = startAngle;
  return visible.map((datum) => {
    const segmentSweep = (datum.value / total) * sweep;
    const arc = {
      ...datum,
      startAngle: cursor,
      endAngle: cursor + segmentSweep,
    };
    cursor += segmentSweep + gap;
    return arc;
  });
}

export function DonutChart({
  accessibilityLabel,
  children,
  data,
  emptyColor,
  gapDegrees = 3,
  innerRadiusRatio = 0.72,
  size = DEFAULT_SIZE,
  startAngle = 0,
  style,
  testID = 'donut-chart',
  trackColor = 'transparent',
}: DonutChartProps): ReactElement {
  const safeSize = Number.isFinite(size) ? Math.max(1, size) : DEFAULT_SIZE;
  const safeRatio = Number.isFinite(innerRadiusRatio) ? innerRadiusRatio : 0.72;
  const center = safeSize / 2;
  const outerRadius = center;
  const innerRadius = Math.min(
    outerRadius - 1,
    Math.max(1, outerRadius * safeRatio),
  );
  const arcs = useMemo(
    () => normalizedArcs(data, startAngle, gapDegrees),
    [data, gapDegrees, startAngle],
  );

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="image"
      accessible
      style={[styles.container, {height: safeSize, width: safeSize}, style]}
      testID={testID}
    >
      <Svg height={safeSize} width={safeSize}>
        <Circle
          cx={center}
          cy={center}
          fill="none"
          r={(outerRadius + innerRadius) / 2}
          stroke={arcs.length === 0 ? (emptyColor ?? trackColor) : trackColor}
          strokeWidth={outerRadius - innerRadius}
          testID={`${testID}-track`}
        />
        {arcs.length === 1 ? (
          <Circle
            cx={center}
            cy={center}
            fill="none"
            r={(outerRadius + innerRadius) / 2}
            stroke={arcs[0]?.color}
            strokeWidth={outerRadius - innerRadius}
            testID={`${testID}-segment-${arcs[0]?.key}`}
          />
        ) : arcs.length > 1 ? (
          arcs.map((arc) => (
            <Path
              d={arcPath(
                center,
                outerRadius,
                innerRadius,
                arc.startAngle,
                arc.endAngle,
              )}
              fill={arc.color}
              key={arc.key}
              testID={`${testID}-segment-${arc.key}`}
            />
          ))
        ) : null}
      </Svg>
      {children === undefined ? null : (
        <View pointerEvents="box-none" style={styles.overlay}>
          {children}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  overlay: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
