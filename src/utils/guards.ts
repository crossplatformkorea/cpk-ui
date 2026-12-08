import React, {cloneElement, type ReactElement} from 'react';
import type {ColorValue, StyleProp, TextStyle, ViewStyle} from 'react-native';
import {
  Button,
  Image,
  Pressable,
  Text,
  TextInput,
  TouchableHighlight,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import {Icon} from '../components/uis/Icon/Icon';

const getRootElementStyleType = (
  element: ReactElement,
): 'TextStyle' | 'ViewStyle' | 'unknown' => {
  if (React.isValidElement(element)) {
    if (
      element.type === Text ||
      element.type === TextInput ||
      element.type === Icon
    ) {
      return 'TextStyle';
    }

    if (
      element.type === Image ||
      element.type === View ||
      element.type === Button ||
      element.type === TouchableHighlight ||
      element.type === TouchableOpacity ||
      element.type === Pressable ||
      element.type === TouchableWithoutFeedback
    ) {
      return 'ViewStyle';
    }
  }

  return 'unknown';
};

type Styled = {style?: StyleProp<ViewStyle | TextStyle>};

/** Any element with props can be given a `style`. */
const takesStyle = (element: ReactElement): element is ReactElement<Styled> =>
  typeof element.props === 'object' && element.props !== null;

type CloneElemColorsParams = {
  /**
   * ReactElement to be cloned to shape default colors.
   */
  element?: ReactElement;
  /**
   * Text color to be applied.
   * If not passed, default color will be applied.
   * Invalid if element is ViewStyle.
   */
  color?: ColorValue;
  /**
   * Background color to be applied.
   * If not passed, default color will be applied.
   * Invalid if element is TextStyle.
   */
  backgroundColor?: ColorValue;
  /**
   * Extra style to be applied.
   */
  style?: ViewStyle;
};

/**
 * This function applies default colors to cloned element.
 *
 * @param {CloneElemColorsParams} params
 * @returns {ReactElement} - Cloned element with default colors if exists. Otherwise, null.
 */
export const cloneElemWithDefaultColors = ({
  element,
  color,
  backgroundColor,
  style,
}: CloneElemColorsParams): ReactElement | null => {
  return element && takesStyle(element)
    ? cloneElement(element, {
        style: [
          getRootElementStyleType(element) === 'TextStyle' && {
            color,
          },
          getRootElementStyleType(element) === 'ViewStyle' && {
            borderColor: color,
            backgroundColor: backgroundColor,
          },
          style,
          element.props.style,
        ],
      })
    : null;
};
