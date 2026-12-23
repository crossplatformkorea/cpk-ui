import * as React from 'react';
import {type ReactElement} from 'react';
import {Platform, StyleSheet, View, type ViewStyle} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import type {ReactTestInstance} from 'react-test-renderer';

import {createComponent, createTestProps} from '../../../../test/testUtils';
import RadioButton from './RadioButton';
import {type RadioButtonType, RadioGroup} from './RadioGroup';

let props: {
  selectedValue: string;
  selectValue: (value: string) => void;
};
let component: ReactElement;
let testingLib: RenderAPI;

const data = ['Person', 'Animal', 'Bird', 'Other'];

describe('[RadioButton] render', () => {
  it('should render without crashing', async () => {
    props = createTestProps({
      selectedValue: data[0],
      selectValue: (value: string) => (props.selectedValue = value),
    });

    component = createComponent(
      <View style={{flexDirection: 'row', marginTop: 24}}>
        <RadioGroup<string>
          data={data}
          selectValue={props.selectValue}
          selectedValue={props.selectedValue}
          title="title"
        />
      </View>,
    );

    testingLib = render(component);

    const baseElement = await waitFor(() => testingLib.toJSON());
    expect(baseElement).toBeTruthy();
    expect(testingLib.getByTestId('radio-group-content')).toHaveStyle({
      flexWrap: 'wrap',
    });
  });

  describe('label', () => {
    it('should render `labels`', async () => {
      component = createComponent(
        <View>
          <View style={{flexDirection: 'row', marginTop: 24}}>
            <RadioGroup<string>
              data={data}
              labels={data}
              selectedValue={data[0]}
              title="title"
            />
          </View>
        </View>,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });

    it('should render `labels` with left position', async () => {
      component = createComponent(
        <View>
          <View style={{flexDirection: 'row', marginTop: 24}}>
            <RadioGroup<string>
              data={data}
              labelPosition="left"
              labels={data}
              selectedValue={data[0]}
              title="title"
            />
          </View>
        </View>,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });
  });

  it('should trigger `selectValue` and change `selectedValue` props', () => {
    props = createTestProps({
      selectedValue: data[0],
      selectValue: (value: string) => (props.selectedValue = value),
    });

    component = createComponent(
      <View style={{flexDirection: 'row', marginTop: 24}}>
        <RadioGroup<string>
          data={data}
          selectValue={props.selectValue}
          selectedValue={props.selectedValue}
          title="title"
        />
      </View>,
    );

    testingLib = render(component);

    const secondOption = testingLib.getByTestId('radio-1');
    expect(props.selectedValue).toEqual(data[0]);

    fireEvent.press(secondOption);
    expect(props.selectedValue).toEqual(data[1]);
  });
});

describe('[RadioButton]', () => {
  it('should render and trigger `onLayout` and change `innerLayout`', () => {
    props = createTestProps({
      selectedValue: data[0],
      selectValue: (value: string) => (props.selectedValue = value),
    });

    component = createComponent(
      <View style={{flexDirection: 'row', marginTop: 24}}>
        <RadioGroup<string>
          data={data}
          selectValue={props.selectValue}
          selectedValue={props.selectedValue}
          title="title"
        />
      </View>,
    );

    testingLib = render(component);

    const circleRadio = testingLib.getByTestId('circle-radio-0');
    // Get initial styles before layout
    const initialStyle = StyleSheet.flatten(circleRadio.props.style) ?? {};
    const initialMargin =
      initialStyle.margin ??
      initialStyle.marginTop ??
      initialStyle.marginRight ??
      initialStyle.marginBottom ??
      initialStyle.marginLeft;

    // Initially margin should be 0 since innerLayout is not set
    expect(initialMargin).toBe(0);

    act(() => {
      circleRadio.props.onLayout({
        nativeEvent: {
          layout: {
            width: 40,
            height: 40,
          },
        },
      });
    });

    // After layout, the styles should reflect the innerLayout values
    // margin should be 2 and borderRadius should be width/2 = 20
    const updatedStyle =
      StyleSheet.flatten(
        testingLib.getByTestId('circle-radio-0').props.style,
      ) ?? {};
    const updatedMargin =
      updatedStyle.margin ??
      updatedStyle.marginTop ??
      updatedStyle.marginRight ??
      updatedStyle.marginBottom ??
      updatedStyle.marginLeft;

    expect(updatedMargin).toBe(2);
    expect(updatedStyle.borderRadius).toBe(20); // 40 / 2
  });

  describe('colors', () => {
    const types = [
      'primary',
      'secondary',
      'success',
      'info',
      'warning',
      'danger',
    ];

    it('should render all colors', async () => {
      component = createComponent(
        <View>
          {types.map((el) => {
            return (
              <View key={el} style={{flexDirection: 'row', marginTop: 24}}>
                <RadioGroup<string>
                  data={data}
                  labels={data}
                  selectedValue={data[0]}
                  title={el}
                  type={el as RadioButtonType}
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

    it('should render `disabled color', async () => {
      component = createComponent(
        <RadioButton disabled={true} label="label" />,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });
  });

  describe('sizes', () => {
    it('should render with small size', async () => {
      component = createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          selectedValue={data[0]}
          size="small"
        />,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });

    it('should render with medium size', async () => {
      component = createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          selectedValue={data[0]}
          size="medium"
        />,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });

    it('should render with large size', async () => {
      component = createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          selectedValue={data[0]}
          size="large"
        />,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });

    it('should render with custom numeric size', async () => {
      component = createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          selectedValue={data[0]}
          size={24}
        />,
      );

      testingLib = render(component);

      const baseElement = await waitFor(() => testingLib.toJSON());
      expect(baseElement).toBeTruthy();
    });
  });

  describe('accessibility', () => {
    it('should have accessibilityRole="radio" on RadioButton', async () => {
      component = createComponent(
        <RadioButton label="Option 1" testID="radio-a11y" />,
      );

      testingLib = render(component);

      const radioButton = testingLib.getByTestId('radio-a11y');
      expect(radioButton.props.accessibilityRole).toBe('radio');
    });

    it('should use label as default accessibilityLabel', async () => {
      component = createComponent(
        <RadioButton label="Option 1" testID="radio-a11y" />,
      );

      testingLib = render(component);

      const radioButton = testingLib.getByTestId('radio-a11y');
      expect(radioButton.props.accessibilityLabel).toBe('Option 1');
    });

    it('should use custom accessibilityLabel when provided', async () => {
      component = createComponent(
        <RadioButton
          label="Option 1"
          testID="radio-a11y"
          accessibilityLabel="Select option one"
        />,
      );

      testingLib = render(component);

      const radioButton = testingLib.getByTestId('radio-a11y');
      expect(radioButton.props.accessibilityLabel).toBe('Select option one');
    });

    it('should expose checked state when selected', async () => {
      component = createComponent(
        <RadioButton label="Option 1" testID="radio-a11y" selected={true} />,
      );

      testingLib = render(component);

      const radioButton = testingLib.getByTestId('radio-a11y');
      expect(radioButton.props.accessibilityState).toEqual({
        checked: true,
        disabled: false,
      });
    });

    it('should have accessibilityState with disabled=true when disabled', async () => {
      component = createComponent(
        <RadioButton label="Option 1" testID="radio-a11y" disabled={true} />,
      );

      testingLib = render(component);

      const radioButton = testingLib.getByTestId('radio-a11y');
      expect(radioButton.props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
    });
  });

  it('dims slightly while it is pressed', () => {
    testingLib = render(
      createComponent(
        <RadioButton label="Option 1" onPress={jest.fn()} testID="radio" />,
      ),
    );

    const opacity = (): unknown =>
      StyleSheet.flatten(testingLib.getByTestId('radio').props.style)?.opacity;

    expect(opacity()).toBeUndefined();

    fireEvent(testingLib.getByTestId('radio'), 'responderGrant', {
      nativeEvent: {pageX: 0, pageY: 0, timestamp: 0},
      persist: jest.fn(),
    });

    expect(opacity()).toBe(0.9);
  });

  describe('keyboard', () => {
    afterEach(() => jest.restoreAllMocks());

    it('selects on Space on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');
      const onPress = jest.fn();
      const preventDefault = jest.fn();

      testingLib = render(
        createComponent(
          <RadioButton label="Option 1" onPress={onPress} testID="radio-key" />,
        ),
      );
      fireEvent(testingLib.getByTestId('radio-key'), 'keyDown', {
        key: ' ',
        preventDefault,
      });

      expect(onPress).toHaveBeenCalledTimes(1);
      // Space would otherwise scroll the page.
      expect(preventDefault).toHaveBeenCalledTimes(1);
    });

    it('ignores Space while disabled, and adds no key handler on native', () => {
      const radio = (
        <RadioButton label="Option 1" onPress={jest.fn()} testID="radio-key" />
      );

      testingLib = render(createComponent(radio));
      expect(
        testingLib.getByTestId('radio-key').props.onKeyDown,
      ).toBeUndefined();

      jest.replaceProperty(Platform, 'OS', 'web');
      testingLib.rerender(
        createComponent(React.cloneElement(radio, {disabled: true})),
      );
      expect(
        testingLib.getByTestId('radio-key').props.onKeyDown,
      ).toBeUndefined();
    });
  });

  describe('touch target', () => {
    afterEach(() => jest.restoreAllMocks());

    it.each([
      ['small', 8],
      ['medium', 6],
      ['large', 4],
    ] as const)('extends a %s radio button to 44 points tall', (size, slop) => {
      testingLib = render(
        createComponent(
          <RadioButton label="Option 1" size={size} testID="radio-target" />,
        ),
      );

      expect(testingLib.getByTestId('radio-target').props.hitSlop).toEqual({
        top: slop,
        bottom: slop,
        left: 0,
        right: 0,
      });
    });

    const layout = (width: number): void => {
      fireEvent(testingLib.getByTestId('radio-target'), 'layout', {
        nativeEvent: {layout: {x: 0, y: 0, width, height: 32}},
      });
    };

    const slop = (): unknown =>
      testingLib.getByTestId('radio-target').props.hitSlop;

    it('extends a radio button without a label to 44 points wide as well', () => {
      testingLib = render(
        createComponent(
          <RadioButton accessibilityLabel="Option 1" testID="radio-target" />,
        ),
      );
      // The circle and its 6 point margins.
      layout(32);

      expect(slop()).toEqual({top: 6, bottom: 6, left: 6, right: 6});
    });

    it('extends the row it measured, whatever margins the circle has', () => {
      testingLib = render(
        createComponent(
          <RadioButton
            accessibilityLabel="Option 1"
            styles={{circleWrapper: {marginLeft: 0, marginRight: 0}}}
            testID="radio-target"
          />,
        ),
      );
      layout(20);

      expect(slop()).toEqual({top: 6, bottom: 6, left: 12, right: 12});
    });

    describe('with an element and no label', () => {
      beforeEach(() => {
        testingLib = render(
          createComponent(
            <RadioButton
              accessibilityLabel="Option 1"
              endElement={<View />}
              testID="radio-target"
            />,
          ),
        );
      });

      it('leaves the width alone until the row is measured', () => {
        expect(slop()).toEqual({top: 6, bottom: 6, left: 0, right: 0});
      });

      it('extends a measured row under 44 points wide', () => {
        // The circle, its margins and the 8 points before the element.
        layout(40);

        expect(slop()).toEqual({top: 6, bottom: 6, left: 2, right: 2});
        expect(
          StyleSheet.flatten(
            testingLib.getByTestId('touch-target-overhang', {
              includeHiddenElements: true,
            }).props.style,
          ),
        ).toMatchObject({top: -6, bottom: -6, start: -2, end: -2});
      });

      it('leaves a measured row that is wide enough alone', () => {
        layout(40);
        layout(96);

        expect(slop()).toEqual({top: 6, bottom: 6, left: 0, right: 0});
      });
    });

    it('measures nothing with a label', () => {
      testingLib = render(
        createComponent(
          <RadioButton
            endElement={<View />}
            label="Option 1"
            testID="with-label"
          />,
        ),
      );

      expect(
        testingLib.getByTestId('with-label').props.onLayout,
      ).toBeUndefined();
    });

    it('counts the padding the row really has, not the default', () => {
      const slopWith = (container: ViewStyle, label: string): unknown =>
        render(
          createComponent(
            <RadioButton
              label={label}
              styles={{container}}
              testID="radio-target"
            />,
          ),
        ).getByTestId('radio-target').props.hitSlop;

      // A 20 point row.
      expect(slopWith({paddingTop: 0, paddingBottom: 0}, 'Option 1')).toEqual({
        top: 12,
        bottom: 12,
        left: 0,
        right: 0,
      });
      // 20 points and 12 above and below: tall enough.
      expect(
        slopWith({paddingTop: 12, paddingBottom: 12}, 'Option 1'),
      ).toBeUndefined();
    });

    /** The style of the row that holds the label: its first host parent. */
    const rowStyleOf = (label: string): ViewStyle => {
      let node = testingLib.getByText(label).parent;

      while (node && typeof node.type !== 'string') {
        node = node.parent;
      }

      return StyleSheet.flatten<ViewStyle>(node?.props.style) ?? {};
    };

    it('lets `padding` in `styles.container` replace the default padding', () => {
      testingLib = render(
        createComponent(
          <RadioButton
            label="Option 1"
            styles={{container: {padding: 0}}}
            testID="radio-target"
          />,
        ),
      );

      const rowStyle = rowStyleOf('Option 1');

      // React Native lets an edge win over `padding`, so a default
      // `paddingTop` would keep the row 32 points tall.
      expect(rowStyle).toMatchObject({flexDirection: 'row', padding: 0});
      expect(rowStyle.paddingTop).toBeUndefined();
      expect(rowStyle.paddingRight).toBeUndefined();
      // A 20 point row.
      expect(testingLib.getByTestId('radio-target').props.hitSlop).toEqual({
        top: 12,
        bottom: 12,
        left: 0,
        right: 0,
      });
    });

    it('pads the side of a label or an element by default', () => {
      testingLib = render(
        createComponent(
          <RadioButton
            label="Option 1"
            startElement={<View />}
            testID="radio-target"
          />,
        ),
      );

      expect(rowStyleOf('Option 1')).toMatchObject({
        paddingTop: 6,
        paddingBottom: 6,
        paddingLeft: 8,
        paddingRight: 8,
      });
    });

    it('adds no slop to a circle that is tall enough', () => {
      testingLib = render(
        createComponent(
          <RadioButton label="Option 1" size={32} testID="radio-target" />,
        ),
      );

      expect(
        testingLib.getByTestId('radio-target').props.hitSlop,
      ).toBeUndefined();
    });

    it('overhangs the radio button by the same amount on the web', () => {
      jest.replaceProperty(Platform, 'OS', 'web');

      testingLib = render(
        createComponent(<RadioButton label="Option 1" testID="radio-target" />),
      );

      expect(
        StyleSheet.flatten(
          testingLib.getByTestId('touch-target-overhang', {
            includeHiddenElements: true,
          }).props.style,
        ),
      ).toMatchObject({top: -6, bottom: -6, start: -0, end: -0});
    });
  });
});

describe('[RadioGroup] options', () => {
  it('keeps the test ID and the label of each option over `radioType`', () => {
    testingLib = render(
      createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          radioType={{
            accessibilityLabel: 'Every option',
            endElement: <View testID="end-element" />,
            testID: 'every-option',
          }}
          selectedValue={data[0]}
        />,
      ),
    );

    expect(testingLib.queryByTestId('every-option')).toBeNull();
    expect(testingLib.queryByLabelText('Every option')).toBeNull();
    data.forEach((label, i) => {
      expect(
        testingLib.getByTestId(`radio-${i}`).props.accessibilityLabel,
      ).toBe(label);
    });
    // The rest of `radioType` still reaches every option.
    expect(testingLib.getAllByTestId('end-element')).toHaveLength(data.length);
  });
});

describe('[RadioGroup] touch target', () => {
  const group = (): ReactElement =>
    createComponent(
      <RadioGroup<string>
        data={data}
        labels={data}
        selectedValue={data[0]}
        style={{marginTop: 24}}
        title="Kind"
      />,
    );

  // The view that holds the title and the options.
  const outer = (): ReactTestInstance => {
    let node = testingLib.getByTestId('radio-group-content').parent;

    while (node && typeof node.type !== 'string') {
      node = node.parent;
    }

    if (!node) throw new Error('The options have no host parent');

    return node;
  };

  it('extends each option and leaves the views around them alone', () => {
    testingLib = render(group());

    data.forEach((_, i) => {
      expect(testingLib.getByTestId(`radio-${i}`).props.hitSlop).toEqual({
        top: 6,
        bottom: 6,
        left: 0,
        right: 0,
      });
    });
    // Slop on a view that is not pressable would take touches beside the
    // options and do nothing with them.
    expect(
      testingLib.getByTestId('radio-group-content').props.hitSlop,
    ).toBeUndefined();
    expect(outer().props.hitSlop).toBeUndefined();
  });
});

describe('[RadioGroup] accessibility', () => {
  it('is a radio group named by its title', () => {
    testingLib = render(
      createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          selectedValue={data[0]}
          title="Kind"
        />,
      ),
    );

    const group = testingLib.getByTestId('radio-group-content');

    expect(group.props.accessibilityRole).toBe('radiogroup');
    expect(group.props.accessibilityLabel).toBe('Kind');
  });

  it('takes its name from `accessibilityLabel` when given', () => {
    testingLib = render(
      createComponent(
        <RadioGroup<string>
          accessibilityLabel="Kind of companion"
          data={data}
          labels={data}
          selectedValue={data[0]}
          title="Kind"
        />,
      ),
    );

    expect(
      testingLib.getByTestId('radio-group-content').props.accessibilityLabel,
    ).toBe('Kind of companion');
  });
});

describe('[RadioGroup] testID', () => {
  it('identifies the outer view, and leaves the ids of the options alone', () => {
    const screen = render(
      createComponent(
        <RadioGroup<string>
          data={data}
          labels={data}
          selectedValue={data[0]}
          testID="kind"
          title="Kind"
        />,
      ),
    );

    expect(screen.getAllByTestId('kind')).toHaveLength(1);
    expect(screen.getByTestId('radio-0')).toBeTruthy();
  });
});
