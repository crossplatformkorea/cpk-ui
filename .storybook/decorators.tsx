import React, {useCallback, useState} from 'react';
import {Platform, StyleSheet, useWindowDimensions, View} from 'react-native';
import {styled} from 'kstyled';
import {CpkProvider} from '../src/providers';
import {pretendard} from '../src/fonts/pretendard';
import {Typography} from '../src/components/uis/Typography/Typography';
import {useTheme} from '../src/providers/ThemeProvider';
import type {ThemeParam} from '../src/utils/theme';
import {StoryEyebrow, StoryPageContext} from './story-ui';

const Container = styled(View)`
  flex: 1;
  align-items: center;
  background-color: ${({theme}) => theme.bg.basic};
`;

/**
 * The name of the story on a phone, where no documentation page is drawn
 * around it: `Inputs/Slider` and `Variants` become the group, the component
 * and the story.
 */
function StoryTitleBar({name, title}: {name: string; title: string}) {
  const {theme} = useTheme();
  const parts = title.split('/');
  const component = parts[parts.length - 1];
  const group = parts.slice(0, -1).join(' / ');

  return (
    <View style={[styles.titleBar, {borderBottomColor: theme.role.border}]}>
      {group ? <StoryEyebrow>{group}</StoryEyebrow> : null}
      <View style={styles.titleRow}>
        <Typography.Heading3
          accessibilityRole="header"
          style={[styles.component, {color: theme.text.basic}]}
        >
          {component}
        </Typography.Heading3>
        <Typography.Body2 style={{color: theme.text.label}}>
          {name}
        </Typography.Body2>
      </View>
    </View>
  );
}

function StoryFrame({
  children,
  name,
  title,
}: {
  children: React.ReactNode;
  name?: string;
  title?: string;
}) {
  const {width} = useWindowDimensions();
  const {theme} = useTheme();
  // On a phone a story that draws one component, with no page of its own,
  // is shown on a stage: a bordered panel, as a case of a page is.
  const [page, setPage] = useState(false);
  const markAsPage = useCallback(() => setPage(true), []);
  const native = Platform.OS !== 'web';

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
        {Platform.OS !== 'web' && title && name ? (
          <StoryTitleBar name={name} title={title} />
        ) : null}
        <StoryPageContext.Provider value={markAsPage}>
          <View
            style={
              native && !page
                ? [
                    styles.stage,
                    {
                      backgroundColor: theme.bg.basic,
                      borderColor: theme.role.border,
                    },
                  ]
                : undefined
            }
          >
            {children}
          </View>
        </StoryPageContext.Provider>
      </View>
    </Container>
  );
}

const styles = StyleSheet.create({
  titleBar: {
    borderBottomWidth: 1,
    gap: 4,
    marginBottom: 24,
    paddingBottom: 16,
  },
  titleRow: {
    alignItems: 'baseline',
    columnGap: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  component: {
    letterSpacing: -0.5,
  },
  stage: {
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 200,
    padding: 24,
  },
});

type ThemeSource = {
  args?: unknown;
  globals?: unknown;
  name?: string;
  title?: string;
};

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
      <StoryFrame name={context.name} title={context.title}>
        <Story />
      </StoryFrame>
    </CpkProvider>
  );
};
