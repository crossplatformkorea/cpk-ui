import '@testing-library/jest-native/extend-expect';

import React, {act, createRef, Profiler, type ReactElement} from 'react';
import {Platform, Text, View} from 'react-native';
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

    it('starts at the original size when minScale is below 1', () => {
      const {ref} = renderZoom({minScale: 0.5});

      expect(valuesOf(ref).scale).toBe(1);
      // The range below 1 is still reachable with a pinch.
      pinchTo(0.5);
      expect(valuesOf(ref).scale).toBe(0.5);
    });

    it('starts at maxScale when the whole range is below 1', () => {
      const {ref} = renderZoom({minScale: 0.2, maxScale: 0.5});

      expect(valuesOf(ref).scale).toBe(0.5);
    });

    it('leaves a drag to the parent at the original size when minScale is below 1', () => {
      const onInteractionStart = jest.fn();
      const {ref} = renderZoom({minScale: 0.5, onInteractionStart});
      const pan = getPanGesture();
      const manager = {
        begin: jest.fn(),
        activate: jest.fn(),
        fail: jest.fn(),
        end: jest.fn(),
        handlerTag: pan.handlerTag,
      };
      const touch = {id: 1, x: 100, y: 100, absoluteX: 100, absoluteY: 100};

      pan.handlers.onTouchesMove?.(
        {
          handlerTag: pan.handlerTag,
          numberOfTouches: 1,
          state: State.BEGAN,
          eventType: 2,
          pointerType: PointerType.TOUCH,
          allTouches: [touch],
          changedTouches: [touch],
        },
        manager,
      );
      expect(manager.fail).toHaveBeenCalledTimes(1);
      expect(manager.activate).not.toHaveBeenCalled();

      panBy(80, 80);
      expect(valuesOf(ref)).toEqual({scale: 1, x: 0, y: 0});
      expect(onInteractionStart).not.toHaveBeenCalled();
    });

    describe('setValues', () => {
      it('holds a position inside the bounds a drag keeps', () => {
        const onTranslateChanged = jest.fn();
        const {ref} = renderZoom({onTranslateChanged});

        // A 200pt view at 2x may travel at most 100pt each way.
        act(() =>
          ref.current?.setValues({scale: 2, translate: {x: 500, y: -500}}),
        );

        expect(valuesOf(ref)).toEqual({scale: 2, x: 100, y: -100});
        expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 100, y: -100});
      });

      it('lets an allowEmpty axis leave the bounds', () => {
        const onTranslateChanged = jest.fn();
        const {ref} = renderZoom({allowEmpty: {x: true}, onTranslateChanged});

        act(() =>
          ref.current?.setValues({scale: 2, translate: {x: 500, y: -500}}),
        );

        expect(valuesOf(ref)).toEqual({scale: 2, x: 500, y: -100});
        expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 500, y: -100});

        const vertical = renderZoom({allowEmpty: {y: true}});
        act(() =>
          vertical.ref.current?.setValues({
            scale: 2,
            translate: {x: 500, y: -500},
          }),
        );
        expect(valuesOf(vertical.ref)).toEqual({scale: 2, x: 100, y: -500});
      });

      it('pulls the content back inside the frame when only the scale shrinks', () => {
        const onTranslateChanged = jest.fn();
        const {ref} = renderZoom({onTranslateChanged});

        act(() =>
          ref.current?.setValues({scale: 2, translate: {x: 100, y: 100}}),
        );
        act(() => ref.current?.setValues({scale: 1}));

        expect(valuesOf(ref)).toEqual({scale: 1, x: 0, y: 0});
        expect(onTranslateChanged).toHaveBeenLastCalledWith({x: 0, y: 0});
      });

      it('does not report a position that a new scale leaves alone', () => {
        const onTranslateChanged = jest.fn();
        const {ref} = renderZoom({onTranslateChanged});

        act(() => ref.current?.setValues({scale: 2}));

        expect(valuesOf(ref)).toEqual({scale: 2, x: 0, y: 0});
        expect(onTranslateChanged).not.toHaveBeenCalled();
      });

      it('keeps the scale when only a position is given', () => {
        const onScaleChanged = jest.fn();
        const {ref} = renderZoom({onScaleChanged});

        act(() => ref.current?.setValues({scale: 2}));
        act(() => ref.current?.setValues({translate: {x: 30, y: -30}}));

        expect(valuesOf(ref)).toEqual({scale: 2, x: 30, y: -30});
        expect(onScaleChanged).toHaveBeenLastCalledWith(2);
      });

      it('takes the position as given before the view is measured', () => {
        const ref = createRef<PinchZoomRef>();
        render(
          createComponent(
            <PinchZoom ref={ref}>
              <View />
            </PinchZoom>,
          ),
        );

        act(() =>
          ref.current?.setValues({scale: 2, translate: {x: 40, y: -40}}),
        );

        expect(valuesOf(ref)).toEqual({scale: 2, x: 40, y: -40});
      });
    });

    describe('accessible zoom', () => {
      const LABEL = 'Floor plan';
      const act11y = (lib: RenderAPI, actionName: string): void => {
        fireEvent(
          lib.getByTestId('pinch-zoom-container'),
          'accessibilityAction',
          {
            nativeEvent: {actionName},
          },
        );
      };
      const valueText = (lib: RenderAPI): unknown =>
        lib.getByTestId('pinch-zoom-container').props.accessibilityValue?.text;

      it('stays out of the accessibility tree without a label', () => {
        const {lib} = renderZoom();
        const view = lib.getByTestId('pinch-zoom-container');

        expect(view.props.accessible).toBeUndefined();
        expect(view.props.accessibilityRole).toBeUndefined();
        expect(view.props.accessibilityActions).toBeUndefined();
        expect(view.props.onAccessibilityAction).toBeUndefined();
        expect(view.props.tabIndex).toBeUndefined();
      });

      it('is an adjustable element whose value is the scale', () => {
        const {lib} = renderZoom({accessibilityLabel: LABEL, maxScale: 3});
        const view = lib.getByTestId('pinch-zoom-container');

        expect(view).toHaveProp('accessible', true);
        expect(view).toHaveProp('accessibilityLabel', LABEL);
        expect(view).toHaveProp('accessibilityRole', 'adjustable');
        expect(view).toHaveProp('accessibilityActions', [
          {name: 'increment'},
          {name: 'decrement'},
        ]);
        expect(view).toHaveProp('accessibilityValue', {
          min: 100,
          max: 300,
          now: 100,
          text: '100%',
        });
        expect(view).toHaveProp('aria-valuemin', 100);
        expect(view).toHaveProp('aria-valuemax', 300);
        expect(view).toHaveProp('aria-valuenow', 100);
        expect(view).toHaveProp('aria-valuetext', '100%');
        // The keys are for the web only.
        expect(view.props.onKeyDown).toBeUndefined();
      });

      it('zooms by a step with the increment and decrement actions', () => {
        const onScaleChanged = jest.fn();
        const {lib} = renderZoom({
          accessibilityLabel: LABEL,
          maxScale: 2,
          onScaleChanged,
        });

        act11y(lib, 'increment');
        expect(onScaleChanged).toHaveBeenLastCalledWith(1.5);
        expect(valueText(lib)).toBe('150%');

        act11y(lib, 'increment');
        expect(onScaleChanged).toHaveBeenLastCalledWith(2);
        expect(valueText(lib)).toBe('200%');

        // Already at maxScale: nothing changes and nothing is reported.
        act11y(lib, 'increment');
        expect(onScaleChanged).toHaveBeenCalledTimes(2);

        act11y(lib, 'decrement');
        expect(onScaleChanged).toHaveBeenLastCalledWith(1.5);
        act11y(lib, 'decrement');
        expect(valueText(lib)).toBe('100%');

        // Already at minScale.
        act11y(lib, 'decrement');
        act11y(lib, 'activate');
        expect(onScaleChanged).toHaveBeenCalledTimes(4);
      });

      it('reads the scale a pinch settles at', () => {
        const {lib} = renderZoom({accessibilityLabel: LABEL});

        act(() => pinchTo(2));

        expect(valueText(lib)).toBe('200%');
      });

      it('reads the scale it was pinched to before it had a label', () => {
        const onScaleChanged = jest.fn();
        const {lib, ref} = renderZoom();
        const labeled = (): ReactElement =>
          createComponent(
            <PinchZoom
              accessibilityLabel={LABEL}
              onScaleChanged={onScaleChanged}
              ref={ref}
            >
              <View />
            </PinchZoom>,
          );

        act(() => pinchTo(2));
        lib.rerender(labeled());

        expect(valueText(lib)).toBe('200%');
        expect(lib.getByTestId('pinch-zoom-container')).toHaveProp(
          'aria-valuenow',
          200,
        );

        // One step up from where the content is, not from the original size.
        act11y(lib, 'increment');
        expect(onScaleChanged).toHaveBeenLastCalledWith(2.5);
        expect(valueText(lib)).toBe('250%');
      });

      it('reads a scale set through the ref before it had a label', () => {
        const {lib, ref} = renderZoom();

        act(() => ref.current?.setValues({scale: 3}));
        lib.rerender(
          createComponent(
            <PinchZoom accessibilityLabel={LABEL} ref={ref}>
              <View />
            </PinchZoom>,
          ),
        );

        expect(valueText(lib)).toBe('300%');
      });

      it('does not render an unlabeled view because of a zoom', () => {
        const onRender = jest.fn();
        const ref = createRef<PinchZoomRef>();
        const lib = render(
          createComponent(
            <Profiler id="zoom" onRender={onRender}>
              <PinchZoom ref={ref}>
                <View />
              </PinchZoom>
            </Profiler>,
          ),
        );

        fireEvent(lib.getByTestId('pinch-zoom-container'), 'layout', {
          nativeEvent: {layout: {x: 0, y: 0, width: SIZE, height: SIZE}},
        });
        const commits = onRender.mock.calls.length;

        act(() => pinchTo(2));
        act(() => panBy(10));
        act(() => ref.current?.setValues({scale: 3}));

        expect(onRender).toHaveBeenCalledTimes(commits);
      });

      it('zooms with the slider keys on the web', () => {
        const os = jest.replaceProperty(Platform, 'OS', 'web');
        const onScaleChanged = jest.fn();
        const {lib} = renderZoom({
          accessibilityLabel: LABEL,
          maxScale: 3,
          onScaleChanged,
        });
        const press = (key: string): jest.Mock => {
          const preventDefault = jest.fn();
          fireEvent(lib.getByTestId('pinch-zoom-container'), 'keyDown', {
            key,
            preventDefault,
          });

          return preventDefault;
        };

        expect(lib.getByTestId('pinch-zoom-container')).toHaveProp(
          'tabIndex',
          0,
        );
        expect(press('ArrowUp')).toHaveBeenCalledTimes(1);
        expect(valueText(lib)).toBe('150%');
        press('ArrowRight');
        expect(valueText(lib)).toBe('200%');
        press('ArrowDown');
        expect(valueText(lib)).toBe('150%');
        press('ArrowLeft');
        expect(valueText(lib)).toBe('100%');
        press('End');
        expect(valueText(lib)).toBe('300%');
        press('Home');
        expect(valueText(lib)).toBe('100%');
        expect(onScaleChanged).toHaveBeenCalledTimes(6);

        // Any other key is left to the page.
        expect(press('a')).not.toHaveBeenCalled();
        expect(onScaleChanged).toHaveBeenCalledTimes(6);
        os.restore();
      });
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
