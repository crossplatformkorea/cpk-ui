// React import is needed for expo-web
import React, {useCallback, useMemo, useState, type ReactElement} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {Pressable, View} from 'react-native';
import {styled, css} from 'kstyled';

import type {IconName} from '../Icon/Icon';
import {Icon} from '../Icon/Icon';

const Container = styled(View)`
  flex-direction: row;
`;

const StarContainer = styled(View)`
  padding: 1px;

  flex-direction: row;
`;

type Styles = {
  /** The view around each of the five icons. It is as wide as one icon. */
  starContainer: StyleProp<ViewStyle>;
};

export type RatingSizeType = 'small' | 'medium' | 'large' | number;

export type RatingProps = {
  /**
   * Given to the view around every icon, so a query by it finds five views,
   * in order.
   */
  testID?: string;
  /** Styles for each part: `starContainer`. */
  styles?: Styles;
  /** Style of the outer view that lays out the five icons. */
  style?: StyleProp<ViewStyle>;
  /**
   * Size of each icon: `small` is 18, `medium` 24 and `large` 32. A number is
   * used as the size.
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
   * Stops the icons from being pressed. They look the same, so use it to show
   * a score that cannot be changed.
   */
  disabled?: boolean;
  /**
   * Color of the icons, filled and empty. Defaults to the theme's text
   * color.
   */
  color?: string;
};

function RatingContainer({
  testID,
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

  const iconPrefix = useMemo(
    () => (iconType === 'star' ? 'Star' : 'QuestBox'),
    [iconType],
  );

  const containerStyles = useMemo(
    () => [
      css`
        flex-direction: ${direction === 'horizontal' ? 'row' : 'column'};
      `,
      style,
    ],
    [direction, style],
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

  const renderStarIcon = useCallback(
    ({key, position}: {key: string; position: number}): ReactElement => {
      const filled = rating >= position + (allowHalfRating ? 0.5 : 0);
      const iconName: IconName = filled ? `${iconPrefix}Fill` : `${iconPrefix}`;
      const halfFilled =
        rating >= position && rating < position + (allowHalfRating ? 0.5 : 0);

      return (
        <StarContainer key={key} style={starContainerStyles} testID={testID}>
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
              <Pressable
                accessibilityLabel={`Rate ${position} out of 5`}
                accessibilityRole="button"
                accessibilityState={{disabled, selected: rating === position}}
                aria-disabled={disabled}
                aria-pressed={rating === position}
                disabled={disabled}
                onPress={() => handlePress(position)}
              >
                <View
                  style={{
                    width: iconSize / 2,
                    height: iconSize,
                    backgroundColor: 'transparent',
                  }}
                />
              </Pressable>
              <Pressable
                accessibilityLabel={`Rate ${position + 0.5} out of 5`}
                accessibilityRole="button"
                accessibilityState={{
                  disabled,
                  selected: rating === position + 0.5,
                }}
                aria-disabled={disabled}
                aria-pressed={rating === position + 0.5}
                disabled={disabled}
                onPress={() => handlePress(position + 0.5)}
              >
                <View
                  style={{
                    width: iconSize / 2,
                    height: iconSize,
                    backgroundColor: 'transparent',
                  }}
                />
              </Pressable>
            </>
          ) : (
            <Pressable
              accessibilityLabel={`Rate ${position} out of 5`}
              accessibilityRole="button"
              accessibilityState={{disabled, selected: rating === position}}
              aria-disabled={disabled}
              aria-pressed={rating === position}
              disabled={disabled}
              onPress={() => handlePress(position)}
            >
              <View
                style={{
                  width: iconSize,
                  height: iconSize,
                  backgroundColor: 'transparent',
                }}
              />
            </Pressable>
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
      disabled,
      handlePress,
    ],
  );

  const stars = useMemo(
    () =>
      [...Array(5)].map((_, index) => {
        const position = index + (allowHalfRating ? 0.5 : 1);

        return renderStarIcon({key: `${_}-${index}`, position});
      }),
    [allowHalfRating, renderStarIcon],
  );

  return <Container style={containerStyles}>{stars}</Container>;
}

RatingContainer.displayName = 'Rating';

export const Rating = React.memo(RatingContainer) as typeof RatingContainer;

export default Rating;
