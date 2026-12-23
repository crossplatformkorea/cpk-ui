// React import is needed for expo-web
import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {Platform, Pressable, View} from 'react-native';
import {styled, css} from 'kstyled';

import type {IconName} from '../Icon/Icon';
import {Icon} from '../Icon/Icon';
import {touchTargetSlop, TouchTargetOverhang} from '../../../utils/touchTarget';
import {DISABLED_OPACITY} from '../../../utils/disabled';
import {useLayoutDirection} from '../../../hooks/useLayoutDirection';

const Container = styled(View)`
  flex-direction: row;
`;

const StarContainer = styled(View)`
  padding: 1px;

  flex-direction: row;
`;

type Styles = {
  /** The view around each of the five icons. It is as wide as one icon. */
  starContainer?: StyleProp<ViewStyle>;
};

export type RatingSizeType = 'small' | 'medium' | 'large' | number;

/** The words assistive technology reads. Every field left out stays English. */
export type RatingLabels = {
  /**
   * Names one step from its score and the highest score. "Rate 3.5 out of 5"
   * unless set.
   */
  step?: (value: number, max: number) => string;
  /**
   * Says the current score of the whole rating, from the score and the
   * highest score. "3.5 out of 5" unless set.
   */
  value?: (value: number, max: number) => string;
};

export type RatingProps = {
  /**
   * Identifies the outer view in tests. The view around each icon gets the
   * same id with `-star-1` to `-star-5` after it.
   */
  testID?: string;
  /**
   * Names the rating as a whole for assistive technology, such as "Order
   * rating". The current score is read after it.
   */
  accessibilityLabel?: string;
  /**
   * The words assistive technology reads for a step and for the current
   * score: `step` and `value`. Pass them to translate the rating.
   */
  labels?: RatingLabels;
  /** Styles for each part: `starContainer`. */
  styles?: Styles;
  /** Style of the outer view that lays out the five icons. */
  style?: StyleProp<ViewStyle>;
  /**
   * Size of each icon: `small` is 18, `medium` 24 and `large` 32. A number is
   * used as the size. In a row, an icon under 44 points takes presses on a
   * 44 point tall area.
   */
  size?: RatingSizeType;
  /** `star` draws stars. `dooboo` draws the `QuestBox` icon in their place. */
  iconType?: 'star' | 'dooboo';
  /**
   * The score shown at first, from 0 to 5. The component keeps the score
   * itself after that and does not follow later changes of this prop.
   */
  initialRating?: number;
  /** Lays the icons out in a row or in a column. */
  direction?: 'horizontal' | 'vertical';
  /**
   * Lets each half of an icon be pressed, so the score moves in steps of 0.5.
   * With `false` a press gives a whole number and no icon is drawn half
   * filled.
   */
  allowHalfRating?: boolean;
  /**
   * Called with the new score each time the user presses an icon, including
   * when it is the score already shown. The lowest score a press gives is
   * one step, not 0.
   */
  onRatingUpdate?: (score: number) => void;
  /**
   * Dims the icons and stops them from being pressed. Assistive technology
   * reads every step as disabled.
   */
  disabled?: boolean;
  /**
   * Color of the icons, filled and empty. Defaults to the theme's text
   * color.
   */
  color?: string;
};

const MAX_RATING = 5;

const DEFAULT_LABELS: Required<RatingLabels> = {
  step: (value, max) => `Rate ${value} out of ${max}`,
  value: (value, max) => `${value} out of ${max}`,
};

function RatingContainer({
  testID,
  accessibilityLabel,
  labels: labelsProp,
  style,
  styles,
  initialRating = 0,
  size = 'medium',
  iconType = 'star',
  onRatingUpdate,
  direction = 'horizontal',
  allowHalfRating = true,
  disabled = false,
  color,
}: RatingProps): ReactElement {
  const iconSize =
    typeof size === 'number'
      ? size
      : size === 'small'
        ? 18
        : size === 'large'
          ? 32
          : 24;
  const [rating, setRating] = useState(initialRating);
  const [rtl, onLayout] = useLayoutDirection();
  // A field passed as undefined keeps its default; a spread would erase it.
  const labels = useMemo(
    () => ({
      step: labelsProp?.step ?? DEFAULT_LABELS.step,
      value: labelsProp?.value ?? DEFAULT_LABELS.value,
    }),
    [labelsProp],
  );

  const iconPrefix = useMemo(
    () => (iconType === 'star' ? 'Star' : 'QuestBox'),
    [iconType],
  );

  const containerStyles = useMemo(
    () => [
      css`
        flex-direction: ${direction === 'horizontal' ? 'row' : 'column'};
      `,
      disabled && {opacity: DISABLED_OPACITY},
      style,
    ],
    [direction, disabled, style],
  );

  // A step is extended away from its neighbors only. In a row that is up and
  // down. In a column a whole step is extended sideways, and a half step has
  // a neighbor on every side.
  const targetSize = useMemo(
    () =>
      direction === 'horizontal'
        ? {height: iconSize}
        : allowHalfRating
          ? {}
          : {width: iconSize},
    [allowHalfRating, direction, iconSize],
  );

  const starContainerStyles = useMemo(
    () => [
      css`
        width: ${iconSize}px;
      `,
      styles?.starContainer,
    ],
    [iconSize, styles?.starContainer],
  );

  const handlePress = useCallback(
    (newRating: number) => {
      setRating(newRating);
      onRatingUpdate?.(newRating);
    },
    [onRatingUpdate],
  );

  const renderStep = useCallback(
    (value: number, width: number): ReactElement => (
      <Pressable
        accessibilityLabel={labels.step(value, MAX_RATING)}
        accessibilityRole="button"
        accessibilityState={{disabled, selected: rating === value}}
        aria-disabled={disabled}
        aria-pressed={rating === value}
        disabled={disabled}
        hitSlop={touchTargetSlop(targetSize)}
        onPress={() => handlePress(value)}
      >
        <TouchTargetOverhang {...targetSize} />
        <View
          style={{
            width,
            height: iconSize,
            backgroundColor: 'transparent',
          }}
        />
      </Pressable>
    ),
    [disabled, handlePress, iconSize, labels, rating, targetSize],
  );

  const renderStarIcon = useCallback(
    ({
      key,
      position,
      star,
    }: {
      key: string;
      position: number;
      star: number;
    }): ReactElement => {
      const filled = rating >= position + (allowHalfRating ? 0.5 : 0);
      const iconName: IconName = filled ? `${iconPrefix}Fill` : `${iconPrefix}`;
      const halfFilled =
        rating >= position && rating < position + (allowHalfRating ? 0.5 : 0);

      return (
        <StarContainer
          key={key}
          style={starContainerStyles}
          testID={testID ? `${testID}-star-${star}` : undefined}
        >
          {halfFilled && allowHalfRating ? (
            <View style={{position: 'absolute'}}>
              <Icon
                color={color}
                name={`${iconPrefix}` as IconName}
                size={iconSize}
                style={{position: 'absolute'}}
              />
              <Icon
                color={color}
                name={`${iconPrefix}HalfFill` as IconName}
                size={iconSize}
                // The icon fills its left half, and in a right-to-left row
                // the first half of a star is the right one.
                style={rtl ? {transform: [{scaleX: -1}]} : undefined}
              />
            </View>
          ) : (
            <Icon
              color={color}
              name={iconName}
              size={iconSize}
              style={{position: 'absolute'}}
            />
          )}
          {allowHalfRating ? (
            <>
              {renderStep(position, iconSize / 2)}
              {renderStep(position + 0.5, iconSize / 2)}
            </>
          ) : (
            renderStep(position, iconSize)
          )}
        </StarContainer>
      );
    },
    [
      rating,
      allowHalfRating,
      iconPrefix,
      starContainerStyles,
      testID,
      color,
      iconSize,
      renderStep,
      rtl,
    ],
  );

  const stars = useMemo(
    () =>
      [...Array(5)].map((_, index) => {
        const position = index + (allowHalfRating ? 0.5 : 1);

        return renderStarIcon({
          key: `${_}-${index}`,
          position,
          star: index + 1,
        });
      }),
    [allowHalfRating, renderStarIcon],
  );

  const valueText = labels.value(rating, MAX_RATING);

  return (
    <Container
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{text: valueText}}
      // The web has no value text for a group, so the score is read as part
      // of its name.
      {...(Platform.OS === 'web'
        ? {
            'aria-label': accessibilityLabel
              ? `${accessibilityLabel}, ${valueText}`
              : valueText,
            role: 'group' as const,
          }
        : null)}
      onLayout={onLayout}
      style={containerStyles}
      testID={testID}
    >
      {stars}
    </Container>
  );
}

RatingContainer.displayName = 'Rating';

export const Rating = React.memo(RatingContainer) as typeof RatingContainer;

export default Rating;
