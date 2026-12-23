import * as React from 'react';
import {type ReactElement} from 'react';
import {I18nManager, Platform, StyleSheet, View, Text} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import type {ReactTestInstance} from 'react-test-renderer';
import {
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';

import {createComponent, createTestProps} from '../../../../test/testUtils';
import {
  type SegmentedControlColorType,
  SegmentedControl,
} from './SegmentedControl';

let props: {
  selectedValue: string | number;
  onValueChange: (value: string | number) => void;
};
let component: ReactElement;
let testingLib: RenderAPI;

const values = [
  {value: 'day', text: 'Day'},
  {value: 'week', text: 'Week'},
  {value: 'month', text: 'Month'},
];

describe('[SegmentedControl] render', () => {
  it('should render without crashing', async () => {
    props = createTestProps({
      selectedValue: 'day',
      onValueChange: (value: string | number) => (props.selectedValue = value),
    });

    component = createComponent(
      <View>
        <SegmentedControl
          values={values}
          onValueChange={props.onValueChange}
          selectedValue={props.selectedValue}
        />
      </View>,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });

  it('should trigger `onValueChange` and change `selectedValue` props', () => {
    props = createTestProps({
      selectedValue: 'day',
      onValueChange: (value: string | number) => (props.selectedValue = value),
    });

    component = createComponent(
      <View>
        <SegmentedControl
          values={values}
          onValueChange={props.onValueChange}
          selectedValue={props.selectedValue}
        />
      </View>,
    );

    testingLib = render(component);

    const secondOption = testingLib.getByTestId('segment-1');
    expect(props.selectedValue).toEqual('day');

    fireEvent.press(secondOption);
    expect(props.selectedValue).toEqual('week');
  });

  it('should not trigger `onValueChange` when disabled', () => {
    props = createTestProps({
      selectedValue: 'day',
      onValueChange: jest.fn(),
    });

    component = createComponent(
      <View>
        <SegmentedControl
          values={values}
          disabled={true}
          onValueChange={props.onValueChange}
          selectedValue={props.selectedValue}
        />
      </View>,
    );

    testingLib = render(component);

    const secondOption = testingLib.getByTestId('segment-1');
    fireEvent.press(secondOption);

    expect(props.onValueChange).not.toHaveBeenCalled();
  });

  it('exposes pressed and disabled states to web accessibility APIs', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl disabled selectedValue="day" values={values} />,
      ),
    );

    expect(
      testingLib.getByTestId('segment-0').props.accessibilityState,
    ).toEqual(expect.objectContaining({disabled: true, selected: true}));
    expect(
      testingLib.getByTestId('segment-1').props.accessibilityState,
    ).toEqual(expect.objectContaining({disabled: true, selected: false}));
  });
});

describe('[SegmentedControl] colors', () => {
  const colors = [
    'primary',
    'secondary',
    'success',
    'info',
    'warning',
    'danger',
    'light',
  ];

  it('should render all colors', async () => {
    component = createComponent(
      <View>
        {colors.map((color) => {
          return (
            <View key={color} style={{marginTop: 24}}>
              <SegmentedControl
                color={color as SegmentedControlColorType}
                values={values}
                selectedValue="day"
              />
            </View>
          );
        })}
      </View>,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });
});

describe('[SegmentedControl] sizes', () => {
  it('should render with small size', async () => {
    component = createComponent(
      <SegmentedControl values={values} selectedValue="day" size="small" />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });

  it('should render with medium size', async () => {
    component = createComponent(
      <SegmentedControl values={values} selectedValue="day" size="medium" />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });

  it('should render with large size', async () => {
    component = createComponent(
      <SegmentedControl values={values} selectedValue="day" size="large" />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });

  it('should render with custom numeric size', async () => {
    component = createComponent(
      <SegmentedControl values={values} selectedValue="day" size={28} />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });
});

describe('[SegmentedControl] with different data lengths', () => {
  it('should render with 2 segments', async () => {
    const twoSegments = [
      {value: 'first', text: 'First'},
      {value: 'second', text: 'Second'},
    ];
    component = createComponent(
      <SegmentedControl values={twoSegments} selectedValue="first" />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
    expect(testingLib.getByTestId('segment-0')).toBeTruthy();
    expect(testingLib.getByTestId('segment-1')).toBeTruthy();
  });

  it('should render with 4 segments', async () => {
    const fourSegments = [
      {value: 1, text: 'One'},
      {value: 2, text: 'Two'},
      {value: 3, text: 'Three'},
      {value: 4, text: 'Four'},
    ];
    component = createComponent(
      <SegmentedControl values={fourSegments} selectedValue={1} />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
    expect(testingLib.getByTestId('segment-0')).toBeTruthy();
    expect(testingLib.getByTestId('segment-1')).toBeTruthy();
    expect(testingLib.getByTestId('segment-2')).toBeTruthy();
    expect(testingLib.getByTestId('segment-3')).toBeTruthy();
  });
});

describe('[SegmentedControl] custom borderRadius', () => {
  it('should render with custom border radius', async () => {
    component = createComponent(
      <SegmentedControl
        borderRadius={16}
        values={values}
        selectedValue="day"
      />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });
});

describe('[SegmentedControl] with ReactElement text', () => {
  it('should render with React elements as text', async () => {
    const valuesWithElements = [
      {
        value: 'grid',
        text: (
          <View>
            <Text>Grid</Text>
          </View>
        ),
      },
      {
        value: 'list',
        text: (
          <View>
            <Text>List</Text>
          </View>
        ),
      },
    ];

    component = createComponent(
      <SegmentedControl values={valuesWithElements} selectedValue="grid" />,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
  });
});

describe('[SegmentedControl] disabled', () => {
  const opacity = (): unknown =>
    StyleSheet.flatten(testingLib.getByTestId('control').props.style)?.opacity;

  it('dims the control', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          disabled
          selectedValue="day"
          testID="control"
          values={values}
        />,
      ),
    );

    expect(opacity()).toBe(0.55);
  });

  it('leaves an enabled control at full strength', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          selectedValue="day"
          testID="control"
          values={values}
        />,
      ),
    );

    expect(opacity()).toBeUndefined();
  });

  it('lets `style` set another opacity', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          disabled
          selectedValue="day"
          style={{opacity: 0.3}}
          testID="control"
          values={values}
        />,
      ),
    );

    expect(opacity()).toBe(0.3);
  });
});

describe('[SegmentedControl] names', () => {
  it('names a segment by its `accessibilityLabel`', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          selectedValue="grid"
          values={[
            {
              value: 'grid',
              text: <View testID="grid-icon" />,
              accessibilityLabel: 'Grid view',
            },
            {value: 'list', text: 'List', accessibilityLabel: 'List view'},
            {value: 'table', text: 'Table'},
          ]}
        />,
      ),
    );

    expect(testingLib.getByTestId('segment-0').props.accessibilityLabel).toBe(
      'Grid view',
    );
    expect(testingLib.getByTestId('segment-1').props.accessibilityLabel).toBe(
      'List view',
    );
    expect(testingLib.getByTestId('segment-2').props.accessibilityLabel).toBe(
      'Table',
    );
  });

  it('names the control as a group with `accessibilityLabel`', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          accessibilityLabel="Period"
          selectedValue="day"
          testID="control"
          values={values}
        />,
      ),
    );

    const control = testingLib.getByTestId('control');

    expect(control.props.accessibilityLabel).toBe('Period');
    expect(control.props.role).toBe('group');
    // The segments stay the buttons they were.
    expect(testingLib.getByTestId('segment-0').props.accessibilityRole).toBe(
      'button',
    );
  });

  it('gives the control no role without a label', () => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          selectedValue="day"
          testID="control"
          values={values}
        />,
      ),
    );

    expect(testingLib.getByTestId('control').props.role).toBeUndefined();
  });
});

describe('[SegmentedControl] in a parent that does not stretch it', () => {
  const layout = (index: number, width: number): void => {
    fireEvent(testingLib.getByTestId(`segment-${index}`), 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width, height: 38}},
    });
  };

  const segmentStyle = (index: number): ReturnType<typeof StyleSheet.flatten> =>
    StyleSheet.flatten(testingLib.getByTestId(`segment-${index}`).props.style);

  beforeEach(() => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          onValueChange={jest.fn()}
          selectedValue="day"
          values={values}
        />,
      ),
    );
  });

  it('shares the width equally while the segments have room', () => {
    // A third of a 351 point row.
    values.forEach((_, index) => layout(index, 117));

    values.forEach((_, index) => {
      expect(segmentStyle(index)).toMatchObject({flex: 1});
      expect(segmentStyle(index)).not.toHaveProperty('flexBasis');
    });
  });

  it('sizes the segments by their labels once one has no room for its label', () => {
    // 12 points of padding on each side, the divider, and nothing between.
    layout(0, 25.33);

    values.forEach((_, index) => {
      expect(segmentStyle(index)).toMatchObject({
        flex: 0,
        flexBasis: 'auto',
        flexGrow: 1,
        flexShrink: 1,
      });
    });
  });

  it('stays sized by the labels after the segments have grown', () => {
    layout(0, 25.33);
    values.forEach((_, index) => layout(index, 60));

    expect(segmentStyle(0)).toMatchObject({flexBasis: 'auto'});
  });

  it('keeps a label on one line', () => {
    values.forEach((item) => {
      expect(testingLib.getByText(item.text).props.numberOfLines).toBe(1);
    });
  });
});

describe('[SegmentedControl] touch target', () => {
  afterEach(() => jest.restoreAllMocks());

  type Item = (typeof values)[number];

  const layout = (index: number, width: number, height: number): void => {
    fireEvent(testingLib.getByTestId(`segment-${index}`), 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width, height}},
    });
  };

  /** Renders one segment per size and reports each size, width by height. */
  const renderMeasured = (
    sizes: readonly (readonly [number, number])[],
    items: Item[] = values.slice(0, sizes.length),
  ): void => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          selectedValue="day"
          testID="control"
          values={items}
        />,
      ),
    );

    sizes.forEach(([width, height], index) => layout(index, width, height));
  };

  const renderWithHeight = (height: number): void =>
    renderMeasured(values.map(() => [100, height]));

  const slop = (index: number): unknown =>
    testingLib.getByTestId(`segment-${index}`).props.hitSlop;

  const hidden = {includeHiddenElements: true};

  /** The views that extend one segment, by test id. */
  const targets = (index: number, testID: string): ReactTestInstance[] =>
    within(testingLib.getByTestId(`segment-${index}`)).queryAllByTestId(
      testID,
      hidden,
    );

  // The bordered row that holds the segments.
  const row = (): ReactTestInstance => {
    let node = testingLib.getByTestId('segment-0').parent;

    while (node && typeof node.type !== 'string') {
      node = node.parent;
    }

    if (!node) throw new Error('The segments have no host parent');

    return node;
  };

  it('extends every segment to 44 points tall once it is measured', () => {
    renderWithHeight(34);

    values.forEach((_, index) => {
      expect(slop(index)).toEqual({top: 5, bottom: 5, left: 0, right: 0});
      expect(targets(index, 'touch-target-overhang')).toHaveLength(1);
    });
  });

  it('extends each segment by its own height', () => {
    // `styles.selectedSegment` can make one segment taller than the others.
    renderMeasured([
      [100, 34],
      [100, 40],
      [100, 46],
    ]);

    expect(slop(0)).toEqual({top: 5, bottom: 5, left: 0, right: 0});
    expect(slop(1)).toEqual({top: 2, bottom: 2, left: 0, right: 0});
    expect(slop(2)).toBeUndefined();
    expect(
      [0, 1, 2].map((index) => targets(index, 'touch-target-overhang').length),
    ).toEqual([1, 1, 0]);
  });

  it('leaves a segment alone until it is measured', () => {
    renderMeasured([[100, 34]], values);

    expect(slop(0)).toEqual({top: 5, bottom: 5, left: 0, right: 0});
    expect(slop(1)).toBeUndefined();
    expect(targets(1, 'touch-target-overhang')).toHaveLength(0);
  });

  it('does not build the segments again for a size it already has', () => {
    renderWithHeight(34);

    const built = slop(0);

    layout(0, 100, 34);

    // The same object: the state did not change, so nothing was rebuilt.
    expect(slop(0)).toBe(built);

    layout(0, 100, 36);

    expect(slop(0)).toEqual({top: 4, bottom: 4, left: 0, right: 0});
  });

  it('adds no slop to the views around the segments', () => {
    renderWithHeight(34);

    // It would take touches beside the segments and do nothing with them.
    expect(testingLib.getByTestId('control').props.hitSlop).toBeUndefined();
    expect(row().props.hitSlop).toBeUndefined();
  });

  it('adds no slop to segments that are tall and wide enough', () => {
    renderWithHeight(46);

    values.forEach((_, index) => {
      expect(slop(index)).toBeUndefined();
      expect(targets(index, 'touch-target-overhang')).toHaveLength(0);
      expect(targets(index, 'segment-edge-target')).toHaveLength(0);
    });
  });

  describe('in a control too narrow for 44 point segments', () => {
    const edgeStyle = (index: number): unknown =>
      StyleSheet.flatten(targets(index, 'segment-edge-target')[0].props.style);

    it('extends the first and the last segment away from their neighbor', () => {
      // Two segments share 64 points.
      renderMeasured([
        [32, 46],
        [32, 46],
      ]);

      expect(slop(0)).toEqual({top: 0, bottom: 0, left: 12, right: 0});
      expect(slop(1)).toEqual({top: 0, bottom: 0, left: 0, right: 12});
      expect(edgeStyle(0)).toMatchObject({
        position: 'absolute',
        top: 0,
        bottom: 0,
        start: -12,
        end: -0,
      });
      expect(edgeStyle(1)).toMatchObject({start: -0, end: -12});
    });

    it('leaves a segment between two others at its width', () => {
      renderMeasured([
        [32, 46],
        [32, 46],
        [32, 46],
      ]);

      // Either side belongs to a neighbor.
      expect(slop(1)).toBeUndefined();
      expect(targets(1, 'segment-edge-target')).toHaveLength(0);
      expect(slop(2)).toEqual({top: 0, bottom: 0, left: 0, right: 12});
    });

    it('extends an only segment on both sides', () => {
      renderMeasured([[32, 46]]);

      expect(slop(0)).toEqual({top: 0, bottom: 0, left: 6, right: 6});
      expect(edgeStyle(0)).toMatchObject({start: -6, end: -6});
    });

    it('extends upward and downward over the whole widened target', () => {
      renderMeasured([
        [32, 34],
        [32, 34],
      ]);

      expect(slop(0)).toEqual({top: 5, bottom: 5, left: 12, right: 0});

      // The overhang is inside the widened view, so it covers the corners.
      const overhangs = within(
        targets(0, 'segment-edge-target')[0],
      ).getAllByTestId('touch-target-overhang', hidden);

      expect(overhangs).toHaveLength(1);
      expect(targets(0, 'touch-target-overhang')).toHaveLength(1);
      expect(StyleSheet.flatten(overhangs[0].props.style)).toMatchObject({
        top: -5,
        bottom: -5,
      });
    });

    it('takes a press on the widened view as a press on the segment', () => {
      const onValueChange = jest.fn();

      testingLib = render(
        createComponent(
          <SegmentedControl
            onValueChange={onValueChange}
            selectedValue="day"
            values={values.slice(0, 2)}
          />,
        ),
      );
      layout(1, 32, 46);

      fireEvent.press(targets(1, 'segment-edge-target')[0]);

      expect(onValueChange).toHaveBeenCalledWith('week');
    });

    it('widens away from the neighbor in a right-to-left document', () => {
      type WebGlobals = {document?: {documentElement?: {dir?: string}}};
      const web = globalThis as WebGlobals;
      const {document} = web;

      jest.replaceProperty(Platform, 'OS', 'web');
      web.document = {documentElement: {dir: 'rtl'}};

      try {
        renderMeasured([
          [32, 46],
          [32, 46],
        ]);

        // The first segment is on the right, and its neighbor on its left.
        expect(edgeStyle(0)).toMatchObject({right: -12, left: -0});
        expect(edgeStyle(1)).toMatchObject({right: -0, left: -12});
      } finally {
        web.document = document;
      }
    });

    it('puts the slop on the other side in a right-to-left layout', () => {
      jest.replaceProperty(I18nManager, 'isRTL', true);

      renderMeasured([
        [32, 46],
        [32, 46],
      ]);

      // `hitSlop` names physical sides; the view uses logical ones.
      expect(slop(0)).toEqual({top: 0, bottom: 0, left: 0, right: 12});
      expect(slop(1)).toEqual({top: 0, bottom: 0, left: 12, right: 0});
      expect(edgeStyle(0)).toMatchObject({start: -12, end: -0});
    });
  });

  it('overhangs every segment by the same amount on the web, unclipped', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    renderWithHeight(38);

    values.forEach((_, index) => {
      expect(
        StyleSheet.flatten(
          targets(index, 'touch-target-overhang')[0].props.style,
        ),
      ).toMatchObject({top: -3, bottom: -3, start: -0, end: -0});
    });

    // A view that clips its overflow would cut the overhang off.
    [testingLib.getByTestId('control'), row()].forEach((view) => {
      expect(StyleSheet.flatten(view.props.style)?.overflow).toBeUndefined();
    });
  });
});
