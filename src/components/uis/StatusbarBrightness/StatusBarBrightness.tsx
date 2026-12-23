import React, {useMemo, type ReactElement} from 'react';
import type {StatusBarStyle} from 'react-native';
import {StatusBar} from 'react-native';
import {useTheme} from '../../../providers/ThemeProvider';

export type StatusBarBrightnessProps = {
  /**
   * The color of the clock and the icons in the status bar: `dark-content`
   * for dark icons, `light-content` for light ones, `default` for the
   * choice of the platform. Without it the icons follow the theme: dark on
   * the light theme and light on the dark theme. Set it on a screen whose
   * top is not the theme background, such as one under a photo.
   */
  type?: StatusBarStyle;
};

function StatusBarBrightnessContainer({
  type,
}: StatusBarBrightnessProps): ReactElement {
  const {themeType} = useTheme();

  // Without a scheme from the system the theme is the light one.
  const statusColor: StatusBarStyle = useMemo(() => {
    return type
      ? type
      : themeType === 'dark'
        ? 'light-content'
        : 'dark-content';
  }, [type, themeType]);

  return <StatusBar barStyle={statusColor} />;
}

StatusBarBrightnessContainer.displayName = 'StatusBarBrightness';

// Export memoized component for better performance
export const StatusBarBrightness = React.memo(
  StatusBarBrightnessContainer,
) as typeof StatusBarBrightnessContainer;

export default StatusBarBrightness;
