import '@testing-library/jest-native/extend-expect';

import React, {type ReactElement} from 'react';
import {I18nManager, StyleSheet} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';

import type {RatingProps} from './Rating';
import {Rating} from './Rating';
import {Icon} from '../Icon/Icon';
import {createComponent} from '../../../../test/testUtils';

const Component = (props?: RatingProps): ReactElement =>
  createComponent(<Rating {...props} />);

describe('Rating', () => {
  test('fills the half that was pressed in a right-to-left layout', () => {
    const halfIcon = (view: ReturnType<typeof render>): unknown =>
      StyleSheet.flatten(
        view
          .UNSAFE_getAllByType(Icon)
          .find((icon) => icon.props.name === 'StarHalfFill')?.props.style,
      )?.transform;

    const view = render(Component({initialRating: 2.5}));

    expect(halfIcon(view)).toBeUndefined();
    view.unmount();

    // The row starts on the right there, so the first half is the right one.
    jest.replaceProperty(I18nManager, 'isRTL', true);

    try {
      expect(halfIcon(render(Component({initialRating: 2.5})))).toEqual([
        {scaleX: -1},
      ]);
    } finally {
      jest.restoreAllMocks();
    }
  });

  const STAR_IDS = [1, 2, 3, 4, 5].map((star) => `rating-star-${star}`);

  test('renders five stars, each with its own test id', () => {
    const {getAllByTestId, getByTestId} = render(
      Component({
        testID: 'rating',
      }),
    );

    // The id itself is on the outer view only.
    expect(getAllByTestId('rating')).toHaveLength(1);
    for (const id of STAR_IDS) expect(getByTestId(id)).toBeTruthy();
    expect(getAllByTestId(/^rating-star-/)).toHaveLength(5);
  });

  test('gives the stars no test id without one', () => {
    const {queryAllByTestId} = render(Component());

    expect(queryAllByTestId(/star/)).toHaveLength(0);
  });

  test('renders half stars when allowHalfRating is true', () => {
    const {getAllByTestId, getAllByRole} = render(
      Component({
        testID: 'rating',
        allowHalfRating: true,
      }),
    );

    expect(getAllByTestId(/^rating-star-/)).toHaveLength(5);
    expect(getAllByRole('button')).toHaveLength(10);
  });

  test('renders `dooboo` iconType', () => {
    const {getAllByTestId} = render(
      Component({
        testID: 'rating',
        iconType: 'dooboo',
      }),
    );

    expect(getAllByTestId(/^rating-star-/)).toHaveLength(5);
  });

  test('calls onRatingUpdate when a star is clicked', () => {
    const handleRatingUpdate = jest.fn();
    const {getAllByRole} = render(
      Component({
        onRatingUpdate: handleRatingUpdate,
      }),
    );
    const thirdStar = getAllByRole('button')[0];

    fireEvent.press(thirdStar);

    expect(handleRatingUpdate).toHaveBeenCalledWith(0.5);
  });

  test('calls onRatingUpdate when a half star is clicked', () => {
    const handleRatingUpdate = jest.fn();
    const {getAllByRole} = render(
      Component({
        onRatingUpdate: handleRatingUpdate,
        allowHalfRating: true,
      }),
    );
    const thirdHalfStar = getAllByRole('button')[1];

    fireEvent.press(thirdHalfStar);

    expect(handleRatingUpdate).toHaveBeenCalledWith(1);
  });

  test('uses one whole-star target when half ratings are disabled', () => {
    const handleRatingUpdate = jest.fn();
    const {getAllByRole} = render(
      Component({
        allowHalfRating: false,
        onRatingUpdate: handleRatingUpdate,
      }),
    );
    const ratingButtons = getAllByRole('button');

    expect(ratingButtons).toHaveLength(5);
    fireEvent.press(ratingButtons[4]);
    expect(handleRatingUpdate).toHaveBeenCalledWith(5);
  });

  test('labels each rating target for assistive technology', () => {
    const {getByRole} = render(Component());

    expect(getByRole('button', {name: 'Rate 0.5 out of 5'})).toBeTruthy();
    expect(getByRole('button', {name: 'Rate 5 out of 5'})).toBeTruthy();
  });

  test('exposes the selected target as a pressed button', () => {
    const {getByRole} = render(Component({initialRating: 3.5}));

    expect(
      getByRole('button', {name: 'Rate 3.5 out of 5'}).props['aria-pressed'],
    ).toBe(true);
    expect(
      getByRole('button', {name: 'Rate 4 out of 5'}).props['aria-pressed'],
    ).toBe(false);
  });

  describe('sizes', () => {
    test.each([
      ['small', 18],
      ['medium', 24],
      ['large', 32],
      [40, 40],
    ] as const)('resolves %s to a %ipx hit target', (size, expectedWidth) => {
      const {getByTestId} = render(Component({size, testID: 'sized'}));

      expect(getByTestId('sized-star-1')).toHaveStyle({
        width: expectedWidth,
      });
    });
  });

  describe('labels', () => {
    test('names every step with the `step` label', () => {
      const {getByRole, queryByRole} = render(
        Component({
          labels: {step: (value, max) => `${max}점 중 ${value}점 주기`},
        }),
      );

      expect(getByRole('button', {name: '5점 중 0.5점 주기'})).toBeTruthy();
      expect(getByRole('button', {name: '5점 중 5점 주기'})).toBeTruthy();
      expect(queryByRole('button', {name: 'Rate 5 out of 5'})).toBeNull();
    });

    test('names whole steps with the `step` label too', () => {
      const {getAllByRole} = render(
        Component({
          allowHalfRating: false,
          labels: {step: (value, max) => `${value}/${max}`},
        }),
      );

      expect(
        getAllByRole('button').map((step) => step.props.accessibilityLabel),
      ).toEqual(['1/5', '2/5', '3/5', '4/5', '5/5']);
    });
  });

  describe('the rating as a whole', () => {
    test('carries its name and the current score', () => {
      const {getByTestId, getAllByRole} = render(
        Component({
          accessibilityLabel: 'Order rating',
          initialRating: 3.5,
          testID: 'rating',
        }),
      );
      const container = getByTestId('rating');

      expect(container).toHaveProp('accessibilityLabel', 'Order rating');
      expect(container).toHaveProp('accessibilityValue', {
        text: '3.5 out of 5',
      });
      // The group role and the composed name are for the web only.
      expect(container.props.role).toBeUndefined();
      expect(container.props['aria-label']).toBeUndefined();

      fireEvent.press(getAllByRole('button')[9]);

      expect(getByTestId('rating')).toHaveProp('accessibilityValue', {
        text: '5 out of 5',
      });
    });

    test('reads the score with the `value` label', () => {
      const {getByTestId} = render(
        Component({
          initialRating: 2,
          labels: {value: (value, max) => `${max}점 중 ${value}점`},
          testID: 'rating',
        }),
      );

      expect(getByTestId('rating')).toHaveProp('accessibilityValue', {
        text: '5점 중 2점',
      });
    });
  });

  describe('styles', () => {
    test('accepts an empty `styles` object', () => {
      const {getByTestId} = render(Component({styles: {}, testID: 'rating'}));

      expect(getByTestId('rating-star-1')).toHaveStyle({width: 24});
    });

    test('applies `styles.starContainer` to every star', () => {
      const {getAllByTestId} = render(
        Component({styles: {starContainer: {marginLeft: 2}}, testID: 'rating'}),
      );

      for (const star of getAllByTestId(/^rating-star-/)) {
        expect(star).toHaveStyle({marginLeft: 2});
      }
    });
  });

  describe('disabled', () => {
    test('dims the stars and takes no press', () => {
      const handleRatingUpdate = jest.fn();
      const {getAllByRole, getByTestId} = render(
        Component({
          disabled: true,
          onRatingUpdate: handleRatingUpdate,
          testID: 'rating',
        }),
      );

      expect(getByTestId('rating')).toHaveStyle({opacity: 0.55});

      fireEvent.press(getAllByRole('button')[3]);

      expect(handleRatingUpdate).not.toHaveBeenCalled();
      for (const step of getAllByRole('button')) {
        expect(step).toBeDisabled();
      }
    });

    test('draws an enabled rating at full opacity', () => {
      const {getByTestId} = render(Component({testID: 'rating'}));

      expect(getByTestId('rating')).not.toHaveStyle({opacity: 0.55});
    });
  });

  describe('touch target', () => {
    const slops = (props: RatingProps): unknown[] => [
      ...new Set(
        render(Component(props))
          .getAllByRole('button')
          .map((step) => JSON.stringify(step.props.hitSlop)),
      ),
    ];

    test.each([
      ['small', 13],
      ['medium', 10],
      ['large', 6],
    ] as const)(
      'extends a %s step in a row to 44 points of height',
      (size, vertical) => {
        const slop = JSON.stringify({
          top: vertical,
          bottom: vertical,
          left: 0,
          right: 0,
        });

        // The width stays: the next step begins where this one ends.
        expect(slops({size})).toEqual([slop]);
        expect(slops({size, allowHalfRating: false})).toEqual([slop]);
      },
    );

    test('adds nothing to a step that is tall enough', () => {
      expect(slops({size: 44})).toEqual([undefined]);
    });

    test('extends a whole step in a column sideways', () => {
      expect(slops({allowHalfRating: false, direction: 'vertical'})).toEqual([
        JSON.stringify({top: 0, bottom: 0, left: 10, right: 10}),
      ]);
    });

    test('leaves a half step in a column as it is, between its neighbors', () => {
      expect(slops({direction: 'vertical'})).toEqual([undefined]);
    });

    test.each<[string, RatingProps, number]>([
      ['every half step in a row', {}, 10],
      ['every whole step in a row', {allowHalfRating: false}, 5],
      [
        'every whole step in a column',
        {allowHalfRating: false, direction: 'vertical'},
        5,
      ],
      ['no half step in a column', {direction: 'vertical'}, 0],
      ['no step that is tall enough', {size: 44}, 0],
    ])('renders an overhang inside %s', (_name, props, count) => {
      const {queryAllByTestId} = render(Component(props));

      // The overhang is hidden from assistive technology, so a query that
      // leaves hidden elements out never finds it.
      expect(
        queryAllByTestId('touch-target-overhang', {
          includeHiddenElements: true,
        }),
      ).toHaveLength(count);
    });

    test('keeps the default words when a label is passed as undefined', () => {
      const {getAllByRole, getByTestId} = render(
        Component({
          initialRating: 2,
          labels: {step: undefined, value: undefined},
          testID: 'rating',
        }),
      );

      expect(getAllByRole('button')[0].props.accessibilityLabel).toBe(
        'Rate 0.5 out of 5',
      );
      expect(getByTestId('rating').props.accessibilityValue).toEqual({
        text: '2 out of 5',
      });
    });
  });
});
