import '@testing-library/jest-native/extend-expect';

import React, {act, createRef, type ReactElement} from 'react';
import {Text, View} from 'react-native';
import {
  PointerType,
  State,
  type GestureTouchEvent,
} from 'react-native-gesture-handler';
import {
  fireGestureHandler,
  getByGestureTestId,
} from 'react-native-gesture-handler/jest-utils';
import type {RenderAPI} from '@testing-library/react-native';
import {fireEvent, render} from '@testing-library/react-native';

import {createComponent, renderedContent} from '../../../../test/testUtils';
import {PinchZoom} from './PinchZoom';
import type {PinchZoomProps, PinchZoomRef} from './PinchZoom';

let testingLib: RenderAPI;

const Component = ({props}: {props?: PinchZoomProps}): ReactElement =>
  createComponent(
    <PinchZoom {...props}>
      <View testID="child-view">
        <Text>Test Child</Text>
      </View>
    </PinchZoom>,
  );

/**
 * The pan gesture PinchZoom registers. It is built with the `Gesture.Pan()`
 * builder, whose gestures keep their callbacks in `handlers`; gestures from
 * the hook API, which the lookup can also return, do not.
 */
const getPanGesture = () => {
  const pan = getByGestureTestId('pinch-zoom-container-pan');

  if (!('handlers' in pan)) {
    throw new Error('Expected a gesture built with the Gesture builder API');
  }

  return pan;
};

describe('[PinchZoom]', () => {
  it('should render without crashing', () => {
    testingLib = render(Component({}));

    const json = testingLib.toJSON();
    expect(renderedContent(json)).toBeTruthy();
  });

  it('should render children correctly', () => {
    testingLib = render(Component({}));

    expect(testingLib.getByTestId('child-view')).toBeTruthy();
    expect(testingLib.getByText('Test Child')).toBeTruthy();
  });

  it('should render with custom testID', () => {
    testingLib = render(Component({props: {testID: 'custom-pinch-zoom'}}));

    expect(testingLib.getByTestId('custom-pinch-zoom')).toBeTruthy();
  });

  it('should render with custom style', () => {
    const customStyle = {backgroundColor: 'red', width: 300, height: 300};
    testingLib = render(Component({props: {style: customStyle}}));

    const container = testingLib.getByTestId('pinch-zoom-container');
    expect(container).toHaveStyle(customStyle);
  });

  it('should accept fixOverflowAfterRelease prop', () => {
    testingLib = render(Component({props: {fixOverflowAfterRelease: false}}));

    expect(testingLib.getByTestId('pinch-zoom-container')).toBeTruthy();
  });

  it('should accept allowEmpty prop', () => {
    testingLib = render(Component({props: {allowEmpty: {x: true, y: false}}}));

    expect(testingLib.getByTestId('pinch-zoom-container')).toBeTruthy();
  });

  it('should render with all props combined', () => {
    const onScaleChanged = jest.fn();
    const onTranslateChanged = jest.fn();
    const onRelease = jest.fn();

    testingLib = render(
      Component({
        props: {
          testID: 'full-props-test',
          style: {backgroundColor: 'blue'},
          onScaleChanged,
          onTranslateChanged,
          onRelease,
          fixOverflowAfterRelease: true,
          allowEmpty: {x: false, y: true},
        },
      }),
    );

    expect(testingLib.getByTestId('full-props-test')).toBeTruthy();
    expect(testingLib.getByTestId('child-view')).toBeTruthy();
  });

  it('clamps imperative zoom values to the public scale range', () => {
    const onScaleChanged = jest.fn();
    const ref = createRef<PinchZoomRef>();
    testingLib = render(
      createComponent(
        <PinchZoom maxScale={3} onScaleChanged={onScaleChanged} ref={ref}>
          <View testID="child-view" />
        </PinchZoom>,
      ),
    );

    act(() => ref.current?.setValues({scale: 9}));
    expect(onScaleChanged).toHaveBeenLastCalledWith(3);
  });

  it('yields rest-scale swipes, pans while zoomed, then yields after reset', () => {
    const ref = createRef<PinchZoomRef>();
    render(
      createComponent(
        <PinchZoom ref={ref}>
          <View />
        </PinchZoom>,
      ),
    );
    const pan = getPanGesture();
    const manager = {
      begin: jest.fn(),
      activate: jest.fn(),
      fail: jest.fn(),
      end: jest.fn(),
      handlerTag: pan.handlerTag,
    };
    const event: GestureTouchEvent = {
      handlerTag: pan.handlerTag,
      numberOfTouches: 1,
      state: State.BEGAN,
      eventType: 2,
      pointerType: PointerType.TOUCH,
      allTouches: [{id: 1, x: 100, y: 100, absoluteX: 100, absoluteY: 100}],
      changedTouches: [{id: 1, x: 100, y: 100, absoluteX: 100, absoluteY: 100}],
    };
    expect(pan.config.manualActivation).toBe(true);
    pan.handlers.onTouchesMove?.(event, manager);
    expect(manager.fail).toHaveBeenCalledTimes(1);
    expect(manager.activate).not.toHaveBeenCalled();
    act(() => ref.current?.setValues({scale: 2}));
    pan.handlers.onTouchesMove?.(event, manager);
    expect(manager.activate).toHaveBeenCalledTimes(1);
    act(() => ref.current?.setValues({scale: 1}));
    pan.handlers.onTouchesMove?.(event, manager);
    expect(manager.fail).toHaveBeenCalledTimes(2);
    expect(manager.activate).toHaveBeenCalledTimes(1);
  });

  it('leaves two-finger movement to the independent pinch recognizer', () => {
    const ref = createRef<PinchZoomRef>();
    render(
      createComponent(
        <PinchZoom ref={ref}>
          <View />
        </PinchZoom>,
      ),
    );
    act(() => ref.current?.setValues({scale: 2}));
    const pan = getPanGesture();
    const manager = {
      begin: jest.fn(),
      activate: jest.fn(),
      fail: jest.fn(),
      end: jest.fn(),
      handlerTag: pan.handlerTag,
    };
    const touches = [
      {id: 1, x: 90, y: 100, absoluteX: 90, absoluteY: 100},
      {id: 2, x: 110, y: 100, absoluteX: 110, absoluteY: 100},
    ];
    pan.handlers.onTouchesMove?.(
      {
        handlerTag: pan.handlerTag,
        numberOfTouches: 2,
        state: State.BEGAN,
        eventType: 2,
        pointerType: PointerType.TOUCH,
        allTouches: touches,
        changedTouches: touches,
      },
      manager,
    );
    expect(manager.fail).toHaveBeenCalledTimes(1);
    expect(manager.activate).not.toHaveBeenCalled();
  });

  describe('gestures', () => {
    const SIZE = 200;

    const renderZoom = (
      props: PinchZoomProps = {},
    ): {ref: React.RefObject<PinchZoomRef | null>; lib: RenderAPI} => {
      const ref = createRef<PinchZoomRef>();
      const lib = render(
        createComponent(
          <PinchZoom ref={ref} {...props}>
            <View />
          </PinchZoom>,
        ),
      );

      fireEvent(
        lib.getByTestId(props.testID ?? 'pinch-zoom-container'),
        'layout',
        {
          nativeEvent: {layout: {x: 0, y: 0, width: SIZE, height: SIZE}},
        },
      );

      return {ref, lib};
    };

    const pinchTo = (
      scale: number,
      focalX = SIZE / 2,
      focalY = SIZE / 2,
      testID = 'pinch-zoom-container',
    ): void => {
      fireGestureHandler(getByGestureTestId(`${testID}-pinch`), [
        {state: State.BEGAN, scale: 1, focalX, focalY},
        {state: State.ACTIVE, scale: 1, focalX, focalY},
        {state: State.ACTIVE, scale, focalX, focalY},
        {state: State.END, scale, focalX, focalY},
      ]);
    };

    const panBy = (translationX: number, translationY = 0): void => {
      fireGestureHandler(getByGestureTestId('pinch-zoom-container-pan'), [
        {state: State.BEGAN, translationX: 0, translationY: 0},
        {state: State.ACTIVE, translationX: 0, translationY: 0},
        {state: State.ACTIVE, translationX, translationY},
        {state: State.END, translationX, translationY},
      ]);
    };

    const valuesOf = (
      ref: React.RefObject<PinchZoomRef | null>,
    ): {scale: number; x: number; y: number} => {
      const animated = ref.current!.animatedValue;

      return {
        scale: animated.scale.get(),
        x: animated.translate.x.get(),
        y: animated.translate.y.get(),
      };
    };

    it('reports every lifecycle callback once a centered pinch settles', () => {
      const onInteractionStart = jest.fn();
      const onScaleChanged = jest.fn();
      const onTranslateChanged = jest.fn();
      const onInteractionEnd = jest.fn();
      const onRelease = jest.fn();
      const {ref} = renderZoom({
        onInteractionStart,
        onScaleChanged,
        onTranslateChanged,
        onInteractionEnd,
        onRelease,
      });

      pinchTo(2);

      expect(onInteractionStart).toHaveBeenCalledTimes(1);
      expect(onScaleChanged).toHaveBeenLastCalledWith(2);
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 0, y: 0});
      expect(onInteractionEnd).toHaveBeenCalledTimes(1);
      expect(onRelease).toHaveBeenCalledTimes(1);
      expect(valuesOf(ref)).toEqual({scale: 2, x: 0, y: 0});
    });

    it('clamps a pinch to maxScale', () => {
      const onScaleChanged = jest.fn();
      const {ref} = renderZoom({maxScale: 3, onScaleChanged});

      pinchTo(10);

      expect(onScaleChanged).toHaveBeenLastCalledWith(3);
      expect(valuesOf(ref).scale).toBe(3);
    });

    it('resets scale and position when pinched below minScale', () => {
      const onScaleChanged = jest.fn();
      const onTranslateChanged = jest.fn();
      const {ref} = renderZoom({onScaleChanged, onTranslateChanged});

      act(() => ref.current?.setValues({scale: 2, translate: {x: 40, y: -40}}));
      pinchTo(0.2);

      expect(onScaleChanged).toHaveBeenLastCalledWith(1);
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 0, y: 0});
      expect(valuesOf(ref)).toEqual({scale: 1, x: 0, y: 0});
    });

    it('keeps the focal point under the fingers while zooming', () => {
      const {ref} = renderZoom();

      // Zooming 2x at the top-left corner pins that corner: the content shifts
      // by exactly the 100pt a 200pt view may travel at 2x.
      pinchTo(2, 0, 0);

      expect(valuesOf(ref)).toEqual({scale: 2, x: 100, y: 100});
    });

    it('pulls content back inside the viewport when zooming out', () => {
      const onTranslateChanged = jest.fn();
      const {ref} = renderZoom({onTranslateChanged});

      act(() =>
        ref.current?.setValues({scale: 2, translate: {x: 100, y: 100}}),
      );
      // 2x -> 1.5x scales the offset to 75pt, past the 50pt allowed at 1.5x.
      pinchTo(0.75);

      expect(valuesOf(ref)).toEqual({scale: 1.5, x: 50, y: 50});
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 50, y: 50});
    });

    it('lets allowEmpty axes leave the viewport bounds', () => {
      const onTranslateChanged = jest.fn();
      const {ref} = renderZoom({allowEmpty: {x: true}, onTranslateChanged});

      act(() =>
        ref.current?.setValues({scale: 2, translate: {x: 100, y: 100}}),
      );
      pinchTo(0.75);

      expect(valuesOf(ref)).toEqual({scale: 1.5, x: 75, y: 50});
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 75, y: 50});
    });

    it('pans zoomed content and clamps it to the viewport bounds', () => {
      const onTranslateChanged = jest.fn();
      const onInteractionStart = jest.fn();
      const {ref} = renderZoom({onInteractionStart, onTranslateChanged});

      act(() => ref.current?.setValues({scale: 2}));

      panBy(30, -20);
      expect(valuesOf(ref)).toEqual({scale: 2, x: 30, y: -20});
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 30, y: -20});
      expect(onInteractionStart).toHaveBeenCalledTimes(1);

      // A 200pt view at 2x may travel at most 100pt each way.
      panBy(500, -500);
      expect(valuesOf(ref)).toEqual({scale: 2, x: 100, y: -100});
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 100, y: -100});
    });

    it('ignores pan movement at rest scale', () => {
      const onInteractionStart = jest.fn();
      const {ref} = renderZoom({onInteractionStart});

      panBy(80, 80);

      expect(valuesOf(ref)).toEqual({scale: 1, x: 0, y: 0});
      expect(onInteractionStart).not.toHaveBeenCalled();
    });

    it('leaves the reset position alone when fixOverflowAfterRelease is off', () => {
      const onTranslateChanged = jest.fn();
      const {ref} = renderZoom({
        allowEmpty: {x: true},
        fixOverflowAfterRelease: false,
        onTranslateChanged,
      });

      act(() => ref.current?.setValues({scale: 2, translate: {x: 40, y: 0}}));
      pinchTo(0.5);

      // The settled value is still reported, but the view is not snapped back.
      expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 0, y: 0});
      expect(valuesOf(ref)).toEqual({scale: 1, x: 20, y: 0});
    });

    it('raises minScale above zero and maxScale to at least minScale', () => {
      const onScaleChanged = jest.fn();
      const {ref} = renderZoom({minScale: 2, maxScale: 1, onScaleChanged});

      expect(valuesOf(ref).scale).toBe(2);
      act(() => ref.current?.setValues({scale: 5}));
      expect(onScaleChanged).toHaveBeenLastCalledWith(2);
    });
  });

  it('warns and skips the zoom transform when style already has a transform', () => {
    const warn = jest
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined);
    const lib = render(
      Component({props: {style: {transform: [{rotate: '10deg'}]}}}),
    );

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('passing transform in style prop'),
    );
    expect(lib.getByTestId('pinch-zoom-container')).toHaveStyle({
      transform: [{rotate: '10deg'}],
    });
    warn.mockRestore();
  });
});
