import '@testing-library/jest-native/extend-expect';

import React, {type ReactElement} from 'react';
import {
  AccessibilityInfo,
  Animated,
  I18nManager,
  Platform,
  StyleSheet,
  Text,
} from 'react-native';
import type {RenderAPI} from '@testing-library/react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import {createComponent} from '../../../../test/testUtils';
import {SwitchToggle, type SwitchToggleSizeType} from './SwitchToggle';

let testingLib: RenderAPI;

describe('[SwitchToggle]', () => {
  const handlePress = jest.fn();

  beforeEach(() => {
    handlePress.mockClear();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });

  it('handles press event', async () => {
    testingLib = render(
      createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
    );

    const {getByRole} = testingLib;
    fireEvent.press(await waitFor(() => getByRole('switch')));
    expect(handlePress).toHaveBeenCalled();
  });

  const getSwitchToggle = ({
    isOn,
    size,
  }: {
    isOn: boolean;
    size?: SwitchToggleSizeType;
  }): ReactElement =>
    createComponent(
      <SwitchToggle
        isOn={isOn}
        size={size}
        offElement={<Text>off</Text>}
        onElement={<Text>on</Text>}
        onPress={handlePress}
        style={{padding: 6}}
        styles={{
          container: {paddingLeft: 6, paddingRight: 5},
          onElementContainer: {padding: 4},
          offElementContainer: {padding: 3},
          circle: {padding: 2},
          button: {padding: 1},
          circleColorOff: 'red',
          circleColorOn: 'blue',
          backgroundColorOn: 'green',
          backgroundColorOff: 'grey',
        }}
      />,
    );

  describe('when switch toggle is on', () => {
    it('renders as on state', async () => {
      testingLib = render(createComponent(getSwitchToggle({isOn: true})));

      // Query the switch itself: the test root renders even when it does not.
      const switchElement = await waitFor(() => testingLib.getByRole('switch'));
      expect(switchElement.props.accessibilityState).toEqual({
        checked: true,
        disabled: false,
      });
      expect(testingLib.getByText('on')).toBeTruthy();
    });
  });

  describe('when switch toggle is off', () => {
    it('renders as off state', () => {
      const component = createComponent(getSwitchToggle({isOn: false}));
      testingLib = render(component);

      expect(testingLib.getByRole('switch').props.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
      expect(testingLib.getByText('off')).toBeTruthy();
    });
  });

  describe('sizes', () => {
    it.each<[string, SwitchToggleSizeType]>([
      ['small', 'small'],
      ['medium', 'medium'],
      ['large', 'large'],
      ['custom numeric', 28],
    ])('renders the switch with %s size', (_name, size) => {
      testingLib = render(
        createComponent(getSwitchToggle({isOn: false, size})),
      );

      // getByRole throws when no switch rendered.
      expect(testingLib.getByRole('switch')).toBeTruthy();
    });
  });

  describe('accessibility', () => {
    it('should have accessibilityRole="switch"', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
      );

      const switchElement = testingLib.getByRole('switch');
      expect(switchElement).toBeTruthy();
    });

    it('should have accessibilityState with checked=true when isOn', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={true} onPress={handlePress} />),
      );

      const json = testingLib.getByRole('switch');
      expect(json.props.accessibilityState).toEqual({
        checked: true,
        disabled: false,
      });
    });

    it('should have accessibilityState with checked=false when not isOn', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
      );

      const json = testingLib.getByRole('switch');
      expect(json.props.accessibilityState).toEqual({
        checked: false,
        disabled: false,
      });
    });

    it('should use custom accessibilityLabel when provided', () => {
      testingLib = render(
        createComponent(
          <SwitchToggle
            isOn={false}
            onPress={handlePress}
            accessibilityLabel="Toggle dark mode"
          />,
        ),
      );

      const json = testingLib.getByRole('switch');
      expect(json.props.accessibilityLabel).toBe('Toggle dark mode');
    });
  });

  type TestInstance = ReturnType<RenderAPI['getByRole']>;

  /**
   * The host views the switch draws, in order: track, element, thumb. The
   * invisible overhang that extends the touch target is left out.
   */
  const hostViews = (): TestInstance[] =>
    testingLib
      .getByRole('switch')
      .findAll(
        (node) =>
          typeof node.type === 'string' &&
          node.props.testID !== 'touch-target-overhang',
      )
      .slice(1);

  const flat = (node: TestInstance | undefined): Record<string, unknown> =>
    StyleSheet.flatten(node?.props.style) ?? {};

  const track = (): TestInstance | undefined => hostViews()[0];
  const thumb = (): TestInstance | undefined => hostViews().at(-1);
  // The flattened style of the view that holds a label.
  const labelBox = (testID: string): Record<string, unknown> => {
    let node = testingLib.getByTestId(testID).parent;

    while (node && typeof node.type !== 'string') node = node.parent;

    return flat(node ?? undefined);
  };

  describe('disabled', () => {
    it('takes no press, dims the track and reports the disabled state', () => {
      testingLib = render(
        createComponent(
          <SwitchToggle disabled isOn={false} onPress={handlePress} />,
        ),
      );

      const switchElement = testingLib.getByRole('switch');

      fireEvent.press(switchElement);

      expect(handlePress).not.toHaveBeenCalled();
      expect(switchElement.props.accessibilityState).toEqual({
        checked: false,
        disabled: true,
      });
      expect(switchElement).toBeDisabled();
      expect(flat(track()).opacity).toBe(0.55);
    });

    it('draws an enabled track at full opacity', () => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={false} onPress={handlePress} />),
      );

      expect(flat(track()).opacity).toBeUndefined();
    });
  });

  describe('in a right-to-left layout', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('moves the thumb toward the left, where the end of the track is', async () => {
      jest.replaceProperty(I18nManager, 'isRTL', true);
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);

      testingLib = render(createComponent(<SwitchToggle isOn={false} />));
      await act(async () => {});

      // At rest the layout puts the thumb at the start, on the right.
      expect(flat(thumb()).transform).toEqual([{translateX: 0}]);

      testingLib.rerender(createComponent(<SwitchToggle isOn={true} />));

      // 26 points of travel. Toward the right it left the track.
      expect(flat(thumb()).transform).toEqual([{translateX: -26}]);
    });

    it('follows the direction of its own subtree on the web', async () => {
      type WebGlobals = {
        document?: {documentElement?: {dir?: string}};
        getComputedStyle?: (node: unknown) => {direction?: string};
        MutationObserver?: unknown;
      };
      const web = globalThis as WebGlobals;
      const changes: (() => void)[] = [];

      jest.replaceProperty(Platform, 'OS', 'web');
      web.MutationObserver = class {
        constructor(callback: () => void) {
          changes.push(callback);
        }
        observe(): void {}
        disconnect(): void {}
      };
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      // A right-to-left document with a left-to-right subtree.
      web.document = {documentElement: {dir: 'rtl'}};
      web.getComputedStyle = () => ({direction: 'ltr'});

      try {
        testingLib = render(
          createComponent(
            <SwitchToggle
              isOn={true}
              onElement={<Text testID="on-label">On</Text>}
              testID="switch"
            />,
          ),
        );
        await act(async () => {});

        expect(flat(thumb()).transform).toEqual([{translateX: -26}]);
        // The label is inset from the side where the track starts: a
        // physical side on the web, for the direction it is told.
        expect(labelBox('on-label')).toMatchObject({paddingRight: 5});

        fireEvent(testingLib.getByTestId('switch'), 'layout', {
          nativeEvent: {
            layout: {x: 0, y: 0, width: 56, height: 30},
            target: {},
          },
        });

        expect(flat(thumb()).transform).toEqual([{translateX: 26}]);
        expect(labelBox('on-label')).toMatchObject({paddingLeft: 5});

        // The subtree turns right to left later, with no new layout.
        web.getComputedStyle = () => ({direction: 'rtl'});
        act(() => changes.forEach((notify) => notify()));

        expect(flat(thumb()).transform).toEqual([{translateX: -26}]);
        expect(labelBox('on-label')).toMatchObject({paddingRight: 5});
      } finally {
        delete web.document;
        delete web.getComputedStyle;
        delete web.MutationObserver;
      }
    });
  });

  describe('reduced motion', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('rests in its state on mount, without a slide', () => {
      const timing = jest.spyOn(Animated, 'timing');

      testingLib = render(createComponent(<SwitchToggle isOn={false} />));

      expect(timing).not.toHaveBeenCalled();
      expect(flat(thumb()).transform).toEqual([{translateX: 0}]);

      // A new `duration` is for the next slide. It does not start one.
      testingLib.rerender(
        createComponent(<SwitchToggle duration={120} isOn={false} />),
      );

      expect(timing).not.toHaveBeenCalled();
    });

    it('slides on from where the thumb is when it turns back halfway', () => {
      const timing = jest.spyOn(Animated, 'timing');

      testingLib = render(createComponent(<SwitchToggle isOn={false} />));
      testingLib.rerender(createComponent(<SwitchToggle isOn={true} />));
      testingLib.rerender(createComponent(<SwitchToggle isOn={false} />));

      expect(timing).toHaveBeenCalledTimes(2);
      // A start value would throw the thumb to the far end first.
      expect(timing.mock.calls[1]?.[1]).not.toHaveProperty('fromValue');
    });

    it('slides the thumb over `duration` by default', () => {
      const timing = jest.spyOn(Animated, 'timing');

      testingLib = render(
        createComponent(<SwitchToggle duration={120} isOn={false} />),
      );
      timing.mockClear();
      testingLib.rerender(
        createComponent(<SwitchToggle duration={120} isOn={true} />),
      );

      expect(timing).toHaveBeenCalledTimes(1);
      expect(timing.mock.calls[0]?.[1]).toMatchObject({
        duration: 120,
        toValue: 1,
      });
    });

    it('moves the thumb and changes the colors at once when the system asks to reduce motion', async () => {
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockResolvedValue(true);
      const timing = jest.spyOn(Animated, 'timing');
      const toggle = (isOn: boolean): ReactElement =>
        createComponent(
          <SwitchToggle
            isOn={isOn}
            styles={{
              backgroundColorOff: 'rgba(0, 0, 0, 1)',
              backgroundColorOn: 'rgba(255, 0, 0, 1)',
            }}
          />,
        );

      testingLib = render(toggle(false));
      await act(async () => {});
      timing.mockClear();

      testingLib.rerender(toggle(true));

      expect(timing).not.toHaveBeenCalled();
      // 56 wide, less the 20 point thumb and 5 points of padding on each side.
      expect(flat(thumb()).transform).toEqual([{translateX: 26}]);
      expect(flat(track()).backgroundColor).toBe('rgba(255, 0, 0, 1)');

      testingLib.rerender(toggle(false));

      expect(timing).not.toHaveBeenCalled();
      expect(flat(thumb()).transform).toEqual([{translateX: 0}]);
      expect(flat(track()).backgroundColor).toBe('rgba(0, 0, 0, 1)');
    });
  });

  describe('on and off elements', () => {
    it.each([
      ['on', true, {alignItems: 'flex-start', paddingStart: 5}],
      ['off', false, {alignItems: 'flex-end', paddingEnd: 5}],
    ] as const)(
      'lays the %s element over the track, out of the row of the thumb',
      (text, isOn, side) => {
        testingLib = render(
          createComponent(
            <SwitchToggle
              isOn={isOn}
              offElement={<Text>off</Text>}
              onElement={<Text>on</Text>}
              size="small"
            />,
          ),
        );

        const [, elementView] = hostViews();

        expect(testingLib.getByText(text)).toBeTruthy();
        // Out of the flow, the element cannot push the thumb along the row.
        expect(flat(elementView)).toMatchObject({
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          justifyContent: 'center',
          ...side,
        });
        // 40 wide, less the 16 point thumb and 5 points of padding on each
        // side: the same travel as a switch with no element.
        expect(flat(thumb()).transform).toEqual([{translateX: isOn ? 14 : 0}]);
      },
    );

    it('lets `styles` move an element', () => {
      testingLib = render(
        createComponent(
          <SwitchToggle
            isOn={true}
            onElement={<Text>on</Text>}
            styles={{onElementContainer: {left: 12}}}
          />,
        ),
      );

      expect(flat(hostViews()[1])).toMatchObject({
        position: 'absolute',
        left: 12,
      });
    });
  });

  describe('touch target', () => {
    it.each<[string, SwitchToggleSizeType, unknown]>([
      ['small', 'small', {top: 10, bottom: 10, left: 2, right: 2}],
      ['medium', 'medium', {top: 7, bottom: 7, left: 0, right: 0}],
      ['large', 'large', {top: 2, bottom: 2, left: 0, right: 0}],
      ['a 48 point', 48, undefined],
    ])('extends %s track to 44 points', (_name, size, slop) => {
      testingLib = render(
        createComponent(<SwitchToggle isOn={false} size={size} />),
      );

      expect(testingLib.getByRole('switch').props.hitSlop).toEqual(slop);
      // The overhanging child is there on every platform, for a track that
      // is extended. It is hidden from assistive technology.
      expect(
        testingLib.queryAllByTestId('touch-target-overhang', {
          includeHiddenElements: true,
        }),
      ).toHaveLength(slop ? 1 : 0);
    });

    it('adds no slop to a track without numeric sides', () => {
      testingLib = render(
        createComponent(
          <SwitchToggle
            isOn={false}
            styles={{container: {width: '100%', height: '100%'}}}
          />,
        ),
      );

      expect(testingLib.getByRole('switch').props.hitSlop).toBeUndefined();
    });
  });

  it.each([
    [false, 'rgba(158, 158, 158, 1)'],
    [true, 'rgba(255, 255, 255, 1)'],
  ])('draws the thumb in the color it is given with isOn %s', (isOn, color) => {
    testingLib = render(
      createComponent(
        <SwitchToggle
          isOn={isOn}
          styles={{circleColorOff: '#9E9E9E', circleColorOn: '#FFFFFF'}}
        />,
      ),
    );

    const thumb = testingLib
      .UNSAFE_getAllByType(Animated.View)
      .map((node) => StyleSheet.flatten(node.props.style))
      .find((style) => 'transform' in style && 'backgroundColor' in style);

    expect(thumb?.backgroundColor.__getValue()).toBe(color);
  });

  describe('pressed', () => {
    it('lowers the opacity of the switch while it is pressed', () => {
      testingLib = render(
        createComponent(
          <SwitchToggle isOn={false} style={{margin: 4}} testID="switch" />,
        ),
      );

      const [pressable] = testingLib.UNSAFE_root.findAll(
        (node) => typeof node.props.style === 'function',
      );
      const style: unknown = pressable?.props.style;

      if (typeof style !== 'function') throw new Error('No style function');

      expect(StyleSheet.flatten(style({pressed: true}))).toEqual({
        margin: 4,
        opacity: 0.8,
      });
      expect(StyleSheet.flatten(style({pressed: false}))).toEqual({margin: 4});
    });
  });
});
