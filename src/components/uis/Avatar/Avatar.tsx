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
import {Icon} from '../Icon/Icon';
import {Typography} from '../Typography/Typography';
import {getInitials} from './utils';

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
   * Identifies the avatar in tests. The image and the initials derive
   * theirs from it: `avatar-image` and `avatar-initials`.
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
   * does.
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
  // Keyed by source, so a new image gets a fresh attempt.
  const [failedSource, setFailedSource] = useState<ImageSourcePropType>();

  const dimension = typeof size === 'number' ? size : SIZES[size];
  const label = accessibilityLabel ?? name;
  const initials = getInitials(name);
  const showImage = !!source && failedSource !== source;

  const containerStyle = [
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
    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        style={containerStyle}
        testID={testID}
      >
        {content}
      </Pressable>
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
});

export default Avatar;
