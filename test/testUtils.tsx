import "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ThemeType, ThemeProvider } from "../src/providers/ThemeProvider";
import React from "react";

export const createTestProps = (
  obj?: Record<string, unknown>
): Record<string, unknown> | unknown | any => ({
  navigation: {
    navigate: jest.fn(),
    goBack: jest.fn(),
  },
  ...obj,
});

export const createComponent = (
  children: React.JSX.Element,
  themeType?: ThemeType
): React.JSX.Element => {
  // Gesture Handler 3 throws in development when a GestureDetector has no
  // GestureHandlerRootView ancestor, exactly as a host app must provide one.
  return (
    <GestureHandlerRootView>
      <ThemeProvider initialThemeType={themeType}>{children}</ThemeProvider>
    </GestureHandlerRootView>
  );
};
