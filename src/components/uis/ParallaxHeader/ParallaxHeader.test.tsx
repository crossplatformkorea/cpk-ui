import React, {Profiler, act, type ReactElement} from 'react';
import {AccessibilityInfo, Platform, View} from 'react-native';
import type {SharedValue} from 'react-native-reanimated';
import {render, type RenderAPI} from '@testing-library/react-native';

import {ThemeProvider} from '../../../providers/ThemeProvider';
import {ParallaxHeader, useParallaxHeader} from './ParallaxHeader';

const mockReactionDependencies = jest.fn();

jest.mock('react-native-reanimated', () => {
  const {useEffect, useRef} = jest.requireActual<typeof React>('react');

  return {
    ...jest.requireActual('react-native-reanimated/mock'),
    // The stock mock ignores reactions. This one runs after each render,
    // which is when a test has moved the scroll offset.
    useAnimatedReaction: <T,>(
      prepare: () => T,
      react: (next: T, previous: T | null) => void,
      dependencies?: unknown[],
    ): void => {
      mockReactionDependencies(dependencies);
      const previous = useRef<T | null>(null);

      useEffect(() => {
        const next = prepare();
        react(next, previous.current);
        previous.current = next;
      });
    },
  };
});

function Example({
  expandedHeight = 180,
  collapsedHeight = 56,
}: {
  expandedHeight?: number;
  collapsedHeight?: number;
}): ReactElement {
  const {scrollOffset} = useParallaxHeader();
  return (
    <ThemeProvider>
      <ParallaxHeader
        collapsedContent={<View testID="compact-title" />}
        collapsedHeight={collapsedHeight}
        expandedContent={<View testID="large-title" />}
        expandedHeight={expandedHeight}
        scrollOffset={scrollOffset}
      >
        <View testID="persistent-navigation" />
      </ParallaxHeader>
    </ThemeProvider>
  );
}

const hidden = {includeHiddenElements: true};

describe('ParallaxHeader', () => {
  it('keeps presentation and interactive navigation in separate layers', () => {
    const screen = render(<Example />);

    expect(screen.getByTestId('large-title')).toBeTruthy();
    expect(screen.getByTestId('compact-title', hidden)).toBeTruthy();
    expect(screen.getByTestId('persistent-navigation')).toBeTruthy();
    expect(screen.getByTestId('parallax-header')).toHaveStyle({height: 180});
    expect(screen.getByTestId('parallax-header-navigation')).toHaveStyle({
      height: 56,
    });
  });

  it('never resolves the expanded surface below the compact height', () => {
    const screen = render(<Example collapsedHeight={64} expandedHeight={40} />);

    expect(screen.getByTestId('parallax-header')).toHaveStyle({height: 64});
    expect(screen.getByTestId('parallax-header-surface')).toHaveStyle({
      height: 64,
    });
  });
});

describe('ParallaxHeader and assistive technology', () => {
  // 180 - 56: the header is fully collapsed after 124 points.
  const DISTANCE = 124;
  let offset = 0;
  let commits = 0;
  const scrollOffset: SharedValue<number> = {
    value: 0,
    get: () => offset,
    set: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    modify: () => undefined,
  };
  const header = (): ReactElement => (
    <ThemeProvider>
      <Profiler
        id="header"
        onRender={() => {
          commits += 1;
        }}
      >
        <ParallaxHeader
          collapsedContent={<View testID="compact-title" />}
          collapsedHeight={56}
          expandedContent={<View testID="large-title" />}
          expandedHeight={180}
          scrollOffset={scrollOffset}
        />
      </Profiler>
    </ThemeProvider>
  );
  // Stands in for a scroll frame: the offset moves and the reaction runs.
  const scrollTo = (screen: RenderAPI, progress: number): void => {
    offset = progress * DISTANCE;
    screen.rerender(header());
  };
  const exposed = (screen: RenderAPI): string[] =>
    ['large-title', 'compact-title'].filter(
      (testID) => screen.queryByTestId(testID) !== null,
    );
  const layer = (
    screen: RenderAPI,
    name: 'expanded' | 'collapsed',
  ): Record<string, unknown> =>
    screen.getByTestId(`parallax-header-${name}`, hidden).props;

  beforeEach(() => {
    offset = 0;
    commits = 0;
  });

  it('exposes only the expanded content while the header is expanded', () => {
    const screen = render(header());

    expect(exposed(screen)).toEqual(['large-title']);
    expect(layer(screen, 'expanded')).toMatchObject({
      accessibilityElementsHidden: false,
      'aria-hidden': false,
      importantForAccessibility: 'auto',
    });
    expect(layer(screen, 'collapsed')).toMatchObject({
      accessibilityElementsHidden: true,
      'aria-hidden': true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  it('trades the contents once, where the fades cross', () => {
    const screen = render(header());

    scrollTo(screen, 0.5);
    expect(exposed(screen)).toEqual(['large-title']);
    scrollTo(screen, 0.69);
    expect(exposed(screen)).toEqual(['large-title']);

    scrollTo(screen, 0.7);
    expect(exposed(screen)).toEqual(['compact-title']);
    expect(layer(screen, 'expanded')).toMatchObject({
      accessibilityElementsHidden: true,
      'aria-hidden': true,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(layer(screen, 'collapsed')).toMatchObject({
      accessibilityElementsHidden: false,
      'aria-hidden': false,
      importantForAccessibility: 'auto',
    });

    scrollTo(screen, 1);
    expect(exposed(screen)).toEqual(['compact-title']);
    scrollTo(screen, 0.2);
    expect(exposed(screen)).toEqual(['large-title']);
  });

  it('renders for the swap only, not for every scroll frame', () => {
    const screen = render(header());
    const frame = (progress: number): number => {
      const before = commits;
      scrollTo(screen, progress);

      return commits - before;
    };

    // One commit is the frame the test itself renders.
    expect(frame(0.1)).toBe(1);
    expect(frame(0.4)).toBe(1);
    // Crossing adds the one state change.
    expect(frame(0.8)).toBe(2);
    expect(frame(0.9)).toBe(1);
    expect(frame(1)).toBe(1);
    expect(frame(0.3)).toBe(2);
  });

  it('swaps at full collapse when the device asks for reduced motion', async () => {
    jest
      .mocked(AccessibilityInfo.isReduceMotionEnabled)
      .mockResolvedValueOnce(true);
    const screen = render(header());
    await act(async () => undefined);

    scrollTo(screen, 0.9);
    expect(exposed(screen)).toEqual(['large-title']);
    scrollTo(screen, 1);
    expect(exposed(screen)).toEqual(['compact-title']);
  });

  it('names the dependencies of the swap on the web only', () => {
    render(header());
    expect(mockReactionDependencies).toHaveBeenLastCalledWith(undefined);

    const os = jest.replaceProperty(Platform, 'OS', 'web');
    render(header());
    expect(mockReactionDependencies).toHaveBeenLastCalledWith([
      expect.objectContaining({get: expect.any(Function)}),
      0.7,
    ]);
    os.restore();
  });

  it('exposes the collapsed content at once when the header cannot collapse', () => {
    const screen = render(<Example collapsedHeight={64} expandedHeight={64} />);

    expect(screen.queryByTestId('large-title')).toBeNull();
    expect(screen.getByTestId('compact-title')).toBeTruthy();
  });
});
