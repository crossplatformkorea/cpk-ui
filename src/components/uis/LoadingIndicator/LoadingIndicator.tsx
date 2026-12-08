import React, {useMemo, useCallback, type ReactElement} from 'react';
import type {
  ImageSourcePropType,
  ImageStyle,
  StyleProp,
  ViewStyle,
} from 'react-native';
import {ActivityIndicator, Image, Platform, View} from 'react-native';
import {styled} from 'kstyled';
import {useTheme} from '../../../providers/ThemeProvider';
import type {BaseComponentProps} from '../../../types/common';

type Styles = {
  /** The spinner. It does not reach an image or a `customElement`. */
  activityIndicator?: ViewStyle;
  /**
   * The image shown for `imgSource`. It is applied after `size`, so a
   * `width` and `height` here win.
   */
  image?: ImageStyle;
};

export type LoadingIndicatorSizeType = 'small' | 'medium' | 'large' | number;

export interface LoadingIndicatorProps extends BaseComponentProps {
  /**
   * Identifies the wrapping view in tests. The spinner and the image derive
   * theirs from it: `<testID>-activity-indicator` and `<testID>-image`.
   */
  testID?: string;
  /**
   * Accepted for consistency with other components. It does not change the
   * indicator.
   */
  disabled?: boolean;
  /**
   * What is loading, for assistive technology: "Loading messages". The
   * default is the English word "Loading". It is not applied to a
   * `customElement`.
   */
  accessibilityLabel?: string;
  /** Style of the view around the indicator, which centers it. */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `activityIndicator` and `image`. */
  styles?: Styles;
  /**
   * Color of the spinner. Without it the spinner takes the theme's
   * `role.secondary` color. It does not tint an image or a `customElement`.
   */
  color?: string;
  /**
   * The spinner comes in two sizes, so `medium` and `large` draw the same
   * one. A number is its size in points on Android and the web; iOS draws
   * the large spinner for it. An image is 30, 40 or 50 points square for
   * `small`, `medium` and `large`, or the number.
   */
  size?: LoadingIndicatorSizeType;
  /**
   * An image shown in place of the spinner, such as an animated GIF. A string
   * is used as its URI.
   */
  imgSource?: string | ImageSourcePropType;
  /**
   * An element, or a function that returns one, shown in place of the spinner
   * and of `imgSource`. Give it its own accessible name: `accessibilityLabel`,
   * `color` and `size` are not applied to it.
   */
  customElement?: ReactElement | (() => ReactElement);
}

const Container = styled(View)`
  justify-content: center;
  align-items: center;
`;

function LoadingIndicator({
  accessibilityLabel = 'Loading',
  customElement,
  style,
  styles,
  size = 'large',
  color,
  imgSource,
  testID,
}: LoadingIndicatorProps): ReactElement {
  const {theme} = useTheme();

  // Convert size to ActivityIndicator compatible format
  // Note: iOS only supports 'small' | 'large', Android also supports numbers
  const activityIndicatorSize: 'small' | 'large' | number = useMemo(() => {
    if (typeof size === 'number') {
      // On iOS, convert numeric sizes to 'large' since numeric sizes aren't supported
      if (Platform.OS === 'ios') return 'large';
      return size;
    }
    if (size === 'medium') return 'large';
    return size;
  }, [size]);

  // Memoize image source processing
  const imageSource = useMemo((): ImageSourcePropType | undefined => {
    if (!imgSource) return undefined;

    if (typeof imgSource === 'string') {
      return {uri: imgSource};
    }
    return imgSource;
  }, [imgSource]);

  // Memoize image style calculation
  const imageStyle = useMemo(() => {
    if (typeof size === 'number') {
      return [{width: size, height: size}, styles?.image];
    }
    return [
      size === 'large'
        ? {width: 50, height: 50}
        : size === 'medium'
          ? {width: 40, height: 40}
          : size === 'small'
            ? {width: 30, height: 30}
            : undefined,
      styles?.image,
    ];
  }, [size, styles?.image]);

  // Memoize activity indicator color
  const activityIndicatorColor = useMemo(() => {
    return color || theme.role.secondary;
  }, [color, theme.role.secondary]);

  // Memoize content renderer
  const renderContent = useCallback(() => {
    if (customElement) {
      return typeof customElement === 'function'
        ? customElement()
        : customElement;
    }

    if (imageSource) {
      return (
        <Image
          accessibilityLabel={accessibilityLabel}
          source={imageSource}
          style={imageStyle}
          testID={`${testID}-image`}
        />
      );
    }

    return (
      <ActivityIndicator
        accessibilityLabel={accessibilityLabel}
        color={activityIndicatorColor}
        size={activityIndicatorSize}
        style={styles?.activityIndicator}
        testID={`${testID}-activity-indicator`}
      />
    );
  }, [
    accessibilityLabel,
    customElement,
    imageSource,
    imageStyle,
    testID,
    activityIndicatorColor,
    activityIndicatorSize,
    styles?.activityIndicator,
  ]);

  return (
    <Container style={style} testID={testID}>
      {renderContent()}
    </Container>
  );
}

// Export memoized component for better performance
export default React.memo(LoadingIndicator) as typeof LoadingIndicator;

// Also export the non-memoized version for cases where memoization is not needed
export {LoadingIndicator};
