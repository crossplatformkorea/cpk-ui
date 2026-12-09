import React from 'react';
import {I18nManager} from 'react-native';
import {render} from '@testing-library/react-native';
import {useReducedMotion, useSharedValue} from 'react-native-reanimated';

import {createComponent} from '../../../../test/testUtils';
import {PageIndicator, pageIndicatorOffset} from './PageIndicator';

jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  useReducedMotion: jest.fn(() => false),
}));

function Example({
  reducedMotion,
  count = 3,
  currentIndex = 0,
  formatAccessibilityValue,
}: {
  reducedMotion?: boolean;
  count?: number;
  currentIndex?: number;
  formatAccessibilityValue?: (page: number, count: number) => string;
}) {
  const progress = useSharedValue(0.5);
  return (
    <PageIndicator
      count={count}
      currentIndex={currentIndex}
      formatAccessibilityValue={formatAccessibilityValue}
      progress={progress}
      reducedMotion={reducedMotion}
      testID="pages"
    />
  );
}

describe('PageIndicator', () => {
  afterEach(() => jest.mocked(useReducedMotion).mockReturnValue(false));
  it('tracks fractional progress, reversal and bounds without waiting for a new index', () => {
    expect(
      [0, 0.25, 0.5, 1, 0.25].map((value) => pageIndicatorOffset(value, 3)),
    ).toEqual([0, 7, 14, 28, 7]);
    expect(pageIndicatorOffset(-1, 3)).toBe(0);
    expect(pageIndicatorOffset(10, 3)).toBe(56);
    expect(pageIndicatorOffset(Number.NaN, 3)).toBe(0);
  });
  it.each(['light', 'dark'] as const)(
    'renders an accessible %s progress surface',
    (theme) => {
      const screen = render(createComponent(<Example />, theme));
      expect(screen.getByTestId('pages')).toHaveProp('accessibilityValue', {
        min: 1,
        max: 3,
        now: 1,
        text: '1 / 3',
      });
      expect(screen.getByTestId('pages')).toHaveProp('aria-valuemin', 1);
      expect(screen.getByTestId('pages')).toHaveProp('aria-valuemax', 3);
      expect(screen.getByTestId('pages')).toHaveProp('aria-valuenow', 1);
      expect(screen.getByTestId('pages')).toHaveProp('aria-valuetext', '1 / 3');
      expect(screen.getByTestId('pages-active')).toHaveStyle({
        transform: [{translateX: 14}],
      });
    },
  );
  it.each([1, 3])(
    'reports the last of %i pages as a page, not as a percentage',
    (count) => {
      // Without a text iOS Fabric reads now / (max - min) as a percentage,
      // which is 150% on the last of three pages counted from 1. The text
      // replaces that reading, so the range can count pages.
      const screen = render(
        createComponent(<Example count={count} currentIndex={count - 1} />),
      );
      expect(screen.getByTestId('pages')).toHaveProp('accessibilityValue', {
        min: 1,
        max: count,
        now: count,
        text: `${count} / ${count}`,
      });
      expect(screen.getByTestId('pages')).toHaveProp('aria-valuemin', 1);
      expect(screen.getByTestId('pages')).toHaveProp('aria-valuenow', count);
    },
  );
  it.each([
    [0.4, 1],
    [0.6, 2],
    [1.5, 3],
    [-3, 1],
    [10, 3],
    [Number.NaN, 1],
  ])('reports a whole page inside the range for index %d', (index, page) => {
    const screen = render(createComponent(<Example currentIndex={index} />));
    expect(screen.getByTestId('pages')).toHaveProp('accessibilityValue', {
      min: 1,
      max: 3,
      now: page,
      text: `${page} / 3`,
    });
    expect(screen.getByTestId('pages')).toHaveProp('aria-valuenow', page);
  });
  it('words the value with formatAccessibilityValue', () => {
    const format = jest.fn(
      (page: number, count: number) => `Page ${page} of ${count}`,
    );
    const screen = render(
      createComponent(
        <Example currentIndex={1} formatAccessibilityValue={format} />,
      ),
    );
    expect(format).toHaveBeenCalledWith(2, 3);
    expect(screen.getByTestId('pages').props.accessibilityValue.text).toBe(
      'Page 2 of 3',
    );
    expect(screen.getByTestId('pages')).toHaveProp(
      'aria-valuetext',
      'Page 2 of 3',
    );
  });
  it('moves toward the left for later pages in a right-to-left layout', () => {
    jest.replaceProperty(I18nManager, 'isRTL', true);

    const screen = render(createComponent(<Example />));

    // Half a page: 14 points from the first dot, which is on the right.
    expect(screen.getByTestId('pages-active')).toHaveStyle({
      transform: [{translateX: -14}],
    });

    jest.restoreAllMocks();
  });
  it('keeps the indicator at the committed page with reduced motion', () => {
    const screen = render(createComponent(<Example reducedMotion />));
    expect(screen.getByTestId('pages-active')).toHaveStyle({
      transform: [{translateX: 0}],
    });
  });
  it('respects the system reduced-motion preference by default', () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    const screen = render(createComponent(<Example />));
    expect(screen.getByTestId('pages-active')).toHaveStyle({
      transform: [{translateX: 0}],
    });
  });
  it('omits empty pagination', () => {
    const screen = render(createComponent(<Example count={0} />));
    expect(screen.queryByTestId('pages')).toBeNull();
  });
  it('does not ask for the value of an empty pager', () => {
    // A formatter may look the page up, and an empty pager has no page 1.
    const format = jest.fn((page: number, count: number) =>
      ['Welcome', 'Sign in'].slice(0, count)[page - 1].toUpperCase(),
    );
    const screen = render(
      createComponent(<Example count={0} formatAccessibilityValue={format} />),
    );
    expect(format).not.toHaveBeenCalled();
    expect(screen.queryByTestId('pages')).toBeNull();

    // The same pager with pages keeps its hooks in order and reads the name.
    screen.rerender(
      createComponent(<Example count={2} formatAccessibilityValue={format} />),
    );
    expect(screen.getByTestId('pages').props.accessibilityValue.text).toBe(
      'WELCOME',
    );
  });
});
