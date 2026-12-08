import * as React from 'react';
import {type ReactElement} from 'react';
import {Platform, StyleSheet, View, Text} from 'react-native';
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

describe('[SegmentedControl] touch target', () => {
  afterEach(() => jest.restoreAllMocks());

  const renderWithHeight = (height: number): void => {
    testingLib = render(
      createComponent(
        <SegmentedControl
          selectedValue="day"
          testID="control"
          values={values}
        />,
      ),
    );

    fireEvent(testingLib.getByTestId('segment-0'), 'layout', {
      nativeEvent: {layout: {x: 0, y: 0, width: 100, height}},
    });
  };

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

    const slop = {top: 5, bottom: 5, left: 0, right: 0};

    values.forEach((_, index) => {
      expect(testingLib.getByTestId(`segment-${index}`).props.hitSlop).toEqual(
        slop,
      );
    });
  });

  it('adds no slop to the views around the segments', () => {
    renderWithHeight(34);

    // It would take touches beside the segments and do nothing with them.
    expect(testingLib.getByTestId('control').props.hitSlop).toBeUndefined();
    expect(row().props.hitSlop).toBeUndefined();
  });

  it('adds no slop to segments that are tall enough', () => {
    renderWithHeight(46);

    expect(testingLib.getByTestId('segment-0').props.hitSlop).toBeUndefined();
  });

  it('overhangs every segment by the same amount on the web, unclipped', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    renderWithHeight(38);

    values.forEach((_, index) => {
      expect(
        StyleSheet.flatten(
          within(testingLib.getByTestId(`segment-${index}`)).getByTestId(
            'touch-target-overhang',
            {includeHiddenElements: true},
          ).props.style,
        ),
      ).toMatchObject({top: -3, bottom: -3, start: -0, end: -0});
    });

    // A view that clips its overflow would cut the overhang off.
    [testingLib.getByTestId('control'), row()].forEach((view) => {
      expect(StyleSheet.flatten(view.props.style)?.overflow).toBeUndefined();
    });
  });
});
