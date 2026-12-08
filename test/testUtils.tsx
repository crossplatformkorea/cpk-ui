import 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {type ThemeType, ThemeProvider} from '../src/providers/ThemeProvider';
import React from 'react';
import type {ReactTestRendererJSON} from 'react-test-renderer';

type TestNavigation = {
  navigation: {navigate: jest.Mock; goBack: jest.Mock};
};

export const createTestProps = <T extends object = Record<never, never>>(
  obj?: T,
): T & TestNavigation =>
  Object.assign(
    {
      navigation: {
        navigate: jest.fn(),
        goBack: jest.fn(),
      },
    },
    obj,
  );

export const createComponent = (
  children: React.JSX.Element,
  themeType?: ThemeType,
): React.JSX.Element => {
  // Gesture Handler 3 throws in development when a GestureDetector has no
  // GestureHandlerRootView ancestor, exactly as a host app must provide one.
  return (
    <GestureHandlerRootView testID={TEST_ROOT_ID}>
      <ThemeProvider initialThemeType={themeType}>{children}</ThemeProvider>
    </GestureHandlerRootView>
  );
};

const TEST_ROOT_ID = 'cpk-test-root';

type RenderedJSON = ReactTestRendererJSON | ReactTestRendererJSON[] | null;

/**
 * What the component itself rendered: `toJSON()` without the
 * GestureHandlerRootView that `createComponent` adds. Null when the component
 * rendered nothing, which the wrapper's own view would otherwise hide.
 */
export const renderedContent = (json: RenderedJSON): RenderedJSON => {
  if (
    json === null ||
    Array.isArray(json) ||
    json.props.testID !== TEST_ROOT_ID
  ) {
    return json;
  }

  const children = (json.children ?? []).filter(
    (child): child is ReactTestRendererJSON => typeof child !== 'string',
  );

  if (children.length === 0) {
    return null;
  }

  return children.length === 1 ? children[0] : children;
};
