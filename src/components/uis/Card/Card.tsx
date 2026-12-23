/**
 * @name Card
 *
 * See the style guide: https://github.com/hyochan/style-guide/blob/main/docs/REACT.md
 */
import React, {type ReactElement} from 'react';
import type {StyleProp, ViewStyle} from 'react-native';
import {View} from 'react-native';
import {styled} from 'kstyled';

import {useTheme} from '../../../providers/ThemeProvider';

type Styles = {
  /** The surface with the fill, the corners, the padding and the shadow. */
  container?: StyleProp<ViewStyle>;
  /** The view directly around `children`, inside the padding. */
  content?: StyleProp<ViewStyle>;
};

export type CardProps = {
  /** Identifies the surface in tests. */
  testID?: string;
  /**
   * Names the card for assistive technology. A pressable card without it is
   * announced by the text inside it. A card without `onPress` becomes one
   * labeled group with it. On iOS a screen reader then reads the label in
   * place of the content and cannot reach a control inside. Android reads
   * the label for the card and still reaches a control inside. On the web
   * the label names the group and the content stays readable. So word the
   * label to stand for the content, and label a passive card only when it
   * holds no controls.
   */
  accessibilityLabel?: string;
  /** What the card holds. */
  children?: React.ReactNode;
  /**
   * How far the card appears to float above the page. It sets the Android
   * elevation and the size of the shadow elsewhere; `0` makes the card flat.
   */
  elevation?: number;
  /** Corner radius of the surface, in points. */
  borderRadius?: number;
  /** Space between the edge of the card and its content, in points. */
  padding?: number;
  /** Space around the card, in points. */
  margin?: number;
  /** Fill of the surface. It defaults to the theme's paper color. */
  backgroundColor?: string;
  /**
   * Style of the surface, applied after the props above, so it can replace
   * any of them. `styles.container` is applied after it.
   */
  style?: StyleProp<ViewStyle>;
  /** Styles for each part: `container` and `content`. */
  styles?: Styles;
  /**
   * Called when the user presses the card. With it the whole card becomes
   * one button that dims while it is pressed.
   */
  onPress?: () => void;
};

export default function Card({
  testID = 'card-container',
  accessibilityLabel,
  children,
  elevation = 2,
  borderRadius = 8,
  padding = 16,
  margin = 0,
  backgroundColor,
  style,
  styles,
  onPress,
}: CardProps): ReactElement {
  const {theme} = useTheme();

  const shadowStyle = React.useMemo(
    () => ({
      elevation: elevation,
      shadowOffset: {
        width: 0,
        height: elevation / 2,
      },
      shadowOpacity: 0.1,
      shadowRadius: elevation,
      shadowColor: theme.text.basic,
    }),
    [elevation, theme.text.basic],
  );

  const containerStyle = React.useMemo(
    () => [
      {
        backgroundColor: backgroundColor || theme.bg.paper,
        borderRadius: borderRadius,
        padding: padding,
        margin: margin,
      },
      shadowStyle,
      style,
      styles?.container,
    ],
    [
      backgroundColor,
      theme.bg.paper,
      borderRadius,
      padding,
      margin,
      shadowStyle,
      style,
      styles?.container,
    ],
  );

  if (onPress) {
    return (
      <TouchableContainer
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        testID={testID}
        style={containerStyle}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={styles?.content}>{children}</View>
      </TouchableContainer>
    );
  }

  return (
    <Container
      testID={testID}
      style={containerStyle}
      // A label needs a role to be valid on the web.
      {...(accessibilityLabel
        ? {accessible: true, accessibilityLabel, role: 'group' as const}
        : null)}
    >
      <View style={styles?.content}>{children}</View>
    </Container>
  );
}

const Container = styled.View`
  background-color: ${({theme}) => theme.bg.paper};
  border-radius: 8px;
`;

const TouchableContainer = styled.TouchableOpacity`
  background-color: ${({theme}) => theme.bg.paper};
  border-radius: 8px;
`;

export {Card};
