/**
 * @name Avatar
 *
 * A person or entity shown as an image, falling back to initials and then to
 * an icon.
 */
import React, {useState, type ReactElement} from 'react';
import type {
  ImageSourcePropType,
  ImageStyle,
  StyleProp,
  TextStyle,
  ViewStyle,
} from 'react-native';
import {Image, Pressable, StyleSheet, View} from 'react-native';

import {useTheme} from '../../../providers/ThemeProvider';
import {TouchTargetOverhang} from '../../../utils/touchTarget';
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {getInitials, isSameSource} from './utils';

export type AvatarSize = 'small' | 'medium' | 'large' | number;
export type AvatarShape = 'circle' | 'rounded';

type Styles = {
  /** The clipped frame that sets the size, the shape and the fill. */
  container?: StyleProp<ViewStyle>;
  /** The image, when there is one to show. */
  image?: StyleProp<ImageStyle>;
  /** The initials. */
  text?: StyleProp<TextStyle>;
};

export type AvatarProps = {
  /**
   * Identifies the avatar in tests. The other parts derive theirs from it:
   * `avatar-image` and `avatar-initials`. On the web an avatar with
   * `onPress` puts it on the button, and the frame under the button is
   * `avatar-frame`.
   */
  testID?: string;
  /**
   * The image to show. When it is missing or fails to load, the avatar shows
   * `fallback`, then the initials of `name`, then an icon.
   */
  source?: ImageSourcePropType;
  /** Whose avatar this is. Gives the initials and the accessibility label. */
  name?: string;
  /** `small` 32, `medium` 40, `large` 56, or a number of points. */
  size?: AvatarSize;
  /**
   * `circle` for a person. `rounded` is a square whose corners are a
   * quarter of its size, for a team, a workspace or a product.
   */
  shape?: AvatarShape;
  /** Shown instead of the initials when there is no image. */
  fallback?: ReactElement;
  /** Overrides `name` for assistive technology. */
  accessibilityLabel?: string;
  /**
   * Called when the user presses the avatar. With it the avatar is
   * announced as a button, so say in `accessibilityLabel` what pressing
   * does. It dims while it is pressed, and an avatar under 44 points takes
   * touches on the 44 points around its center. The target follows a numeric
   * `width` or `height` in `style` or `styles.container`.
   */
  onPress?: () => void;
  /** Style of the frame. `styles.container` is applied after it. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container`, `image` and `text`. */
  styles?: Styles;
};

const SIZES = {small: 32, medium: 40, large: 56} as const;

export function Avatar({
  testID = 'avatar',
  source,
  name,
  size = 'medium',
  shape = 'circle',
  fallback,
  accessibilityLabel,
  onPress,
  style,
  styles,
}: AvatarProps): ReactElement {
  const {theme} = useTheme();
  // Kept with its source, so a new image gets a fresh attempt, and so does
  // this one when it comes back after another.
  const [failedSource, setFailedSource] = useState<ImageSourcePropType>();
  // The web draws the pressed look on the frame under its button.
  const [pressed, setPressed] = useState(false);

  const dimension = typeof size === 'number' ? size : SIZES[size];
  const label = accessibilityLabel ?? name;
  const initials = getInitials(name);
  const failed =
    failedSource !== undefined && isSameSource(failedSource, source);
  const showImage = !!source && !failed;

  if (failedSource !== undefined && !failed) setFailedSource(undefined);

  const containerStyle: StyleProp<ViewStyle> = [
    baseStyles.container,
    {
      width: dimension,
      height: dimension,
      borderRadius: shape === 'circle' ? dimension / 2 : dimension / 4,
      backgroundColor: theme.bg.paper,
    },
    style,
    styles?.container,
  ];

  const content = showImage ? (
    <Image
      accessible={false}
      onError={() => setFailedSource(source)}
      source={source}
      style={[{width: dimension, height: dimension}, styles?.image]}
      testID={`${testID}-image`}
    />
  ) : (
    (fallback ??
    (initials ? (
      <Typography.Body2
        // The size is a share of the frame, which does not grow with the
        // system text.
        allowFontScaling={false}
        // The avatar's label already names the person in full.
        aria-hidden={!!label}
        numberOfLines={1}
        style={[
          {
            color: theme.text.basic,
            fontSize: dimension * 0.4,
            lineHeight: dimension * 0.5,
          },
          styles?.text,
        ]}
        testID={`${testID}-initials`}
      >
        {initials}
      </Typography.Body2>
    ) : (
      <Icon
        color={theme.text.placeholder}
        name="User"
        size={dimension * 0.55}
      />
    )))
  );

  if (onPress) {
    const frame = StyleSheet.flatten(containerStyle);
    const borderRadius = frame?.borderRadius;
    // The size that is drawn: `style` and `styles.container` can replace the
    // preset. A side given in another unit keeps the preset.
    const drawnWidth =
      typeof frame?.width === 'number' ? frame.width : dimension;
    const drawnHeight =
      typeof frame?.height === 'number' ? frame.height : dimension;
    // The frame cannot clip here: the touch target reaches past its edge, on
    // every platform, so that a parent that wraps the avatar tightly does
    // not cut the target down to the drawn circle.
    const clipped = (
      <View
        style={[StyleSheet.absoluteFill, baseStyles.container, {borderRadius}]}
      >
        {content}
      </View>
    );

    return (
      <View
        style={[
          containerStyle,
          baseStyles.unclipped,
          pressed && baseStyles.pressed,
        ]}
        testID={`${testID}-frame`}
      >
        {/* A labeled button lies over what it shows instead of holding it.
            Initials inside it would be visible text that is not part of its
            name, which WCAG 2.5.3 (Label in Name) does not allow. */}
        {label ? clipped : null}
        <Pressable
          accessibilityLabel={label}
          accessibilityRole="button"
          onPress={onPress}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={[StyleSheet.absoluteFill, {borderRadius}]}
          testID={testID}
        >
          {/* Without a label the button is named by what it shows. */}
          {label ? null : clipped}
          <TouchTargetOverhang height={drawnHeight} width={drawnWidth} />
        </Pressable>
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={label}
      accessibilityRole={label ? 'image' : undefined}
      // Without a label the avatar is decoration next to a visible name.
      accessible={!!label}
      style={containerStyle}
      testID={testID}
    >
      {content}
    </View>
  );
}

const baseStyles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  unclipped: {overflow: 'visible'},
  pressed: {opacity: 0.6},
});

export default Avatar;
