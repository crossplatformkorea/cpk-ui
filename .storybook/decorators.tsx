import React from 'react';
import {useWindowDimensions, View} from 'react-native';
import {styled} from 'kstyled';
import {CpkProvider} from '../src/providers';
import {pretendard} from '../src/fonts/pretendard';
import type {ThemeParam} from '../src/utils/theme';

const Container = styled(View)`
  flex: 1;
  align-items: center;
  background-color: ${({theme}) => theme.bg.basic};
`;

function StoryFrame({children}: {children: React.ReactNode}) {
  const {width} = useWindowDimensions();

  return (
    <Container>
      <View
        // scripts/a11y-audit.js waits for this before it reads a story: it
        // only mounts once the provider has settled its fonts.
        testID="story-frame"
        style={{
          maxWidth: 1180,
          paddingHorizontal: width < 600 ? 16 : width < 900 ? 24 : 36,
          paddingVertical: width < 600 ? 20 : 32,
          width: '100%',
        }}
      >
        {children}
      </View>
    </Container>
  );
}

type ThemeSource = {args?: unknown; globals?: unknown};

function asksForDark(source: unknown): boolean {
  return (
    typeof source === 'object' &&
    source !== null &&
    'theme' in source &&
    source.theme === 'dark'
  );
}

export const withThemeProvider = (
  Story: React.FC,
  context: ThemeSource,
  customTheme?: ThemeParam,
) => {
  // In Storybook React Native, theme is passed via context.args.theme
  // In Storybook Web, it's passed via context.globals.theme
  const themeType: 'light' | 'dark' =
    asksForDark(context.args) || asksForDark(context.globals)
      ? 'dark'
      : 'light';

  return (
    <CpkProvider
      key={themeType}
      font={pretendard}
      themeConfig={{
        initialThemeType: themeType,
        customTheme,
      }}
    >
      <StoryFrame>
        <Story />
      </StoryFrame>
    </CpkProvider>
  );
};
