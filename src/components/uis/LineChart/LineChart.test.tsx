import '@testing-library/jest-native/extend-expect';

import React from 'react';
import {I18nManager, Platform, StyleSheet} from 'react-native';
import {Circle, Text as SvgText} from 'react-native-svg';
import {fireEvent, render} from '@testing-library/react-native';

import {createComponent} from '../../../../test/testUtils';
import {LineChart} from './LineChart';

const data = [
  {key: 'jan', label: 'Jan', value: 10},
  {key: 'feb', label: 'Feb', value: 20},
  {key: 'mar', label: 'Mar', value: 15},
];

describe('[LineChart]', () => {
  it('renders an accessible responsive chart', () => {
    const screen = render(
      createComponent(
        <LineChart accessibilityLabel="Monthly trend" data={data} />,
      ),
    );

    const chart = screen.getByTestId('line-chart');
    expect(chart).toHaveProp('accessibilityLabel', 'Monthly trend');
    expect(chart).toHaveProp('accessible', true);
    expect(chart).toHaveProp('role', 'img');
    expect(screen.queryByTestId('line-chart-point-0')).toBeNull();
  });

  it('summarises the series when no label is given', () => {
    const screen = render(
      createComponent(
        <LineChart data={data} formatValue={(value) => `$${value}`} />,
      ),
    );

    expect(screen.getByTestId('line-chart')).toHaveProp(
      'accessibilityLabel',
      'Jan: $10, Feb: $20, Mar: $15',
    );
  });

  it('groups point buttons instead of nesting them in an image', () => {
    const screen = render(
      createComponent(
        <LineChart
          accessibilityLabel="Monthly trend"
          data={data}
          onSelect={jest.fn()}
        />,
      ),
    );

    const chart = screen.getByTestId('line-chart');
    expect(chart).toHaveProp('role', 'group');
    expect(chart).toHaveProp('accessible', false);
    expect(screen.getByTestId('line-chart-point-0')).toHaveProp(
      'accessibilityRole',
      'button',
    );
  });

  it('names the drawing in front of the point buttons on native', () => {
    const screen = render(
      createComponent(
        <LineChart
          accessibilityLabel="Monthly trend"
          data={data}
          onSelect={jest.fn()}
        />,
      ),
    );

    // A view that is not an accessibility element is never read on iOS, so
    // the name moves from the container to the drawing.
    expect(screen.getByTestId('line-chart').props.accessibilityLabel).toBe(
      undefined,
    );
    const drawing = screen.getByTestId('line-chart-drawing');
    expect(drawing).toHaveProp('accessible', true);
    expect(drawing).toHaveProp('accessibilityLabel', 'Monthly trend');
    expect(drawing).toHaveProp('role', 'img');
    // The buttons are siblings of the image, after it.
    const [first, ...rest] = screen.getByTestId('line-chart').children;
    expect(first).toBe(drawing.parent ?? drawing);
    expect(rest).toHaveLength(data.length);
  });

  it('summarises the series on the drawing when an interactive chart has no label', () => {
    const screen = render(
      createComponent(<LineChart data={data} onSelect={jest.fn()} />),
    );

    expect(screen.getByTestId('line-chart-drawing')).toHaveProp(
      'accessibilityLabel',
      'Jan: 10, Feb: 20, Mar: 15',
    );
  });

  it('keeps the name on the group on the web', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    const screen = render(
      createComponent(
        <LineChart
          accessibilityLabel="Monthly trend"
          data={data}
          onSelect={jest.fn()}
        />,
      ),
    );

    expect(screen.getByTestId('line-chart')).toHaveProp(
      'accessibilityLabel',
      'Monthly trend',
    );
    expect(screen.getByTestId('line-chart')).toHaveProp('role', 'group');
    const drawing = screen.getByTestId('line-chart-drawing');
    expect(drawing.props.accessible).toBeUndefined();
    expect(drawing.props.accessibilityLabel).toBeUndefined();

    jest.restoreAllMocks();
  });

  it('leaves the drawing of a read-only chart unnamed', () => {
    const screen = render(
      createComponent(
        <LineChart accessibilityLabel="Monthly trend" data={data} />,
      ),
    );

    const drawing = screen.getByTestId('line-chart-drawing');
    expect(drawing.props.accessible).toBeUndefined();
    expect(drawing.props.accessibilityLabel).toBeUndefined();
  });

  it('formats a non-finite value as the zero it is drawn at', () => {
    const formatValue = jest.fn((value: number) => `${value} visits`);
    const broken = [
      {key: 'jan', label: 'Jan', value: 10},
      {key: 'feb', label: 'Feb', value: Number.NaN},
      {key: 'mar', label: 'Mar', value: Number.POSITIVE_INFINITY},
    ];
    const screen = render(
      createComponent(
        <LineChart
          data={broken}
          formatValue={formatValue}
          onSelect={jest.fn()}
          selectedKey="feb"
        />,
      ),
    );

    // The tooltip, the summary and the point buttons all read zero.
    expect(
      screen
        .UNSAFE_getAllByType(SvgText)
        .map((text): unknown => text.props.children),
    ).toContain('0 visits');
    expect(screen.getByTestId('line-chart-drawing')).toHaveProp(
      'accessibilityLabel',
      'Jan: 10 visits, Feb: 0 visits, Mar: 0 visits',
    );
    expect(screen.getByTestId('line-chart-point-2')).toHaveProp(
      'accessibilityLabel',
      'Mar: 0 visits',
    );
    expect(formatValue).toHaveBeenCalled();
    for (const [value] of formatValue.mock.calls) {
      expect(Number.isFinite(value)).toBe(true);
    }
  });

  it('hands the original datum to onSelect', () => {
    const onSelect = jest.fn();
    const broken = [{key: 'jan', label: 'Jan', value: Number.NaN}];
    const screen = render(
      createComponent(<LineChart data={broken} onSelect={onSelect} />),
    );

    fireEvent.press(screen.getByTestId('line-chart-point-0'));
    expect(onSelect).toHaveBeenCalledWith(broken[0], 0);
  });

  it('gives each point the touch area nearest to it', () => {
    const screen = render(
      createComponent(<LineChart data={data} onSelect={jest.fn()} />),
    );
    const slot = (index: number): {left?: unknown; width?: unknown} =>
      StyleSheet.flatten(
        screen.getByTestId(`line-chart-point-${index}`).props.style,
      );

    // Default 320pt frame: points at 20, 160 and 300.
    expect(slot(0)).toMatchObject({left: 0, width: 90});
    expect(slot(1)).toMatchObject({left: 90, width: 140});
    expect(slot(2)).toMatchObject({left: 230, width: 90});
  });

  it('widens the tooltip to fit a long formatted value', () => {
    const screen = render(
      createComponent(
        <LineChart
          data={data}
          formatValue={(value) => `₩${value * 100000}`}
          selectedKey="mar"
        />,
      ),
    );
    const tooltip = screen.getByTestId('line-chart-tooltip');

    // `₩1500000` is 8 glyphs; the frame is 320pt wide.
    expect(tooltip.props.width).toBe(88);
    screen.rerender(
      createComponent(
        <LineChart
          data={data}
          formatValue={(value) =>
            `₩${(value * 1000000).toLocaleString('en-US')}`
          }
          selectedKey="mar"
        />,
      ),
    );
    const wide = screen.getByTestId('line-chart-tooltip');
    // `₩15,000,000` is 11 glyphs.
    expect(wide.props.width).toBe(11 * 7 + 24);
    expect(wide.props.x + wide.props.width).toBeLessThanOrEqual(316);
  });

  it('keeps a long or Hangul tooltip inside a narrow frame', () => {
    const screen = render(
      createComponent(
        <LineChart
          data={data}
          formatValue={() => '지출 합계 일백이십팔만사천원'}
          selectedKey="jan"
        />,
      ),
    );
    const tooltip = screen.getByTestId('line-chart-tooltip');

    // 13 Hangul glyphs and two spaces; the box stays inside the frame even
    // above the first point.
    expect(tooltip.props.width).toBe(13 * 11 + 2 * 7 + 24);
    expect(tooltip.props.x).toBeGreaterThanOrEqual(4);

    screen.rerender(
      createComponent(
        <LineChart
          data={data}
          formatValue={() => 'x'.repeat(60)}
          selectedKey="mar"
        />,
      ),
    );
    const capped = screen.getByTestId('line-chart-tooltip');
    expect(capped.props.width).toBe(312);
    expect(capped.props.x).toBe(4);
  });

  it('draws an all-zero series on the baseline', () => {
    const zero = [
      {key: 'jan', label: 'Jan', value: 0},
      {key: 'feb', label: 'Feb', value: 0},
    ];
    const screen = render(createComponent(<LineChart data={zero} />));
    const [first] = screen.UNSAFE_getAllByType(Circle);

    // Regular 220pt frame with a 30pt bottom inset.
    expect(first?.props.cy).toBe(190);
  });

  it('selects a point through its full-width target', () => {
    const onSelect = jest.fn();
    const screen = render(
      createComponent(<LineChart data={data} onSelect={onSelect} />),
    );

    fireEvent.press(screen.getByTestId('line-chart-point-1'));
    expect(onSelect).toHaveBeenCalledWith(data[1], 1);
  });

  it('exposes the selected point to assistive technology', () => {
    const screen = render(
      createComponent(
        <LineChart data={data} onSelect={jest.fn()} selectedKey="feb" />,
      ),
    );

    expect(
      screen.getByTestId('line-chart-point-1').props.accessibilityState,
    ).toEqual({selected: true});
  });

  it('states the selected point through aria-pressed on the web', () => {
    jest.replaceProperty(Platform, 'OS', 'web');

    const screen = render(
      createComponent(
        <LineChart data={data} onSelect={jest.fn()} selectedKey="feb" />,
      ),
    );

    expect(screen.getByTestId('line-chart-point-1').props['aria-pressed']).toBe(
      true,
    );
    expect(screen.getByTestId('line-chart-point-0').props['aria-pressed']).toBe(
      false,
    );

    jest.restoreAllMocks();
  });

  it('renders an empty state without point targets', () => {
    const screen = render(
      createComponent(<LineChart data={[]} emptyLabel="Nothing yet" />),
    );

    expect(screen.queryByTestId('line-chart-point-0')).toBeNull();
    expect(screen.getByTestId('line-chart-empty')).toBeTruthy();
  });

  it('centres a single value and keeps it selectable', () => {
    const single = [{key: 'jan', label: 'Jan', value: 10}];
    const onSelect = jest.fn();
    const screen = render(
      createComponent(<LineChart data={single} onSelect={onSelect} />),
    );

    fireEvent.press(screen.getByTestId('line-chart-point-0'));
    expect(onSelect).toHaveBeenCalledWith(single[0], 0);
  });

  it('keeps dense and non-finite input inside one responsive chart', () => {
    const dense = Array.from({length: 24}, (_, index) => ({
      key: String(index),
      label: String(index + 1),
      value: index === 12 ? Number.POSITIVE_INFINITY : index * 100,
    }));
    const screen = render(
      createComponent(
        <LineChart data={dense} onSelect={jest.fn()} variant="compact" />,
      ),
    );

    expect(screen.getByTestId('line-chart')).toHaveStyle({height: 160});
    expect(screen.getByTestId('line-chart-point-23')).toBeTruthy();
  });
});

describe('[LineChart] layout', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const days = Array.from({length: 30}, (_, index) => ({
    key: `day-${index + 1}`,
    label: `Day ${index + 1}`,
    value: index,
  }));

  type Label = {text: string; x: number};

  const labelsOf = (view: ReturnType<typeof render>): Label[] =>
    view
      .UNSAFE_getAllByType(SvgText)
      .filter((node) => node.props.fontSize === 10)
      .map((node) => ({text: node.props.children, x: node.props.x}));

  it('keeps each press target over its point in a right-to-left layout', () => {
    // React Native swaps left and right there, and the drawing stays as it is.
    jest.replaceProperty(I18nManager, 'isRTL', true);

    const view = render(
      createComponent(<LineChart data={data} onSelect={jest.fn()} />),
    );
    const style = StyleSheet.flatten(
      view.getByTestId('line-chart-point-2').props.style,
    );

    // The last point is drawn on the right: 230 to 320 from the left edge.
    expect(style.end).toBe(230);
    expect(style.left).toBeUndefined();
  });

  it('draws every label while they fit', () => {
    const view = render(createComponent(<LineChart data={data} />));

    expect(labelsOf(view).map(({text}) => text)).toEqual(['Jan', 'Feb', 'Mar']);
    expect(labelsOf(view).map(({x}) => x)).toEqual([20, 160, 300]);
  });

  it.each([
    ['dates', (index: number) => `12/${String(index + 1).padStart(2, '0')}`],
    ['times', (index: number) => `${String(index + 8).padStart(2, '0')}:00`],
  ])('draws every one of twelve %s across a phone', (_, label) => {
    const view = render(
      createComponent(
        <LineChart
          data={Array.from({length: 12}, (__, index) => ({
            key: String(index),
            label: label(index),
            value: index,
          }))}
        />,
      ),
    );

    fireEvent(view.getByTestId('line-chart'), 'layout', {
      nativeEvent: {layout: {width: 343, height: 220}},
    });

    expect(labelsOf(view)).toHaveLength(12);
  });

  it('draws the only label among empty ones', () => {
    const view = render(
      createComponent(
        <LineChart
          data={Array.from({length: 9}, (_, index) => ({
            key: String(index),
            label: index === 3 ? 'September 15' : '',
            value: index,
          }))}
        />,
      ),
    );

    expect(labelsOf(view).map(({text}) => text)).toEqual(['September 15']);
  });

  it('leaves labels out rather than drawing them over each other', () => {
    const view = render(createComponent(<LineChart data={days} />));
    const labels = labelsOf(view);

    expect(labels.length).toBeGreaterThan(3);
    expect(labels.length).toBeLessThan(12);
    expect(labels[0].text).toBe('Day 1');
    // Every point is still drawn.
    expect(view.UNSAFE_getAllByType(Circle)).toHaveLength(30);

    // "Day 30" is about 30 points wide at this size.
    for (let index = 1; index < labels.length; index += 1) {
      expect(labels[index].x - labels[index - 1].x).toBeGreaterThan(30);
    }
  });

  it('always draws the label of the selected point', () => {
    const view = render(
      createComponent(<LineChart data={days} selectedKey="day-12" />),
    );
    const labels = labelsOf(view);

    expect(labels.map(({text}) => text)).toContain('Day 12');

    for (let index = 1; index < labels.length; index += 1) {
      expect(labels[index].x - labels[index - 1].x).toBeGreaterThan(30);
    }
  });

  it('keeps long labels at the ends inside the chart', () => {
    const view = render(
      createComponent(
        <LineChart
          data={[
            {key: 'a', label: 'First quarter', value: 1},
            {key: 'b', label: 'Fourth quarter', value: 2},
          ]}
        />,
      ),
    );
    const [first, last] = labelsOf(view);

    // Half of about 70 points, on both sides of the middle of the label.
    expect(first.x).toBeGreaterThanOrEqual(32);
    expect(last.x).toBeLessThanOrEqual(320 - 32);
  });
});
