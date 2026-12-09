import React, {
  createContext,
  useContext,
  useLayoutEffect,
  type ReactNode,
} from 'react';
import type {StyleProp, TextStyle, ViewStyle} from 'react-native';
import {ScrollView, StyleSheet, View} from 'react-native';

import {Typography} from '../src/components/uis/Typography/Typography';
import {useTheme} from '../src/providers/ThemeProvider';

/**
 * Set by the frame around every story: a story that lays out its own page
 * with `StoryCanvas` calls it, and the frame then draws no stage around it.
 */
export const StoryPageContext = createContext<(() => void) | undefined>(
  undefined,
);

type StoryChildrenProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Small capitals above a title: the group of a component, a category. */
export function StoryEyebrow({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const {theme} = useTheme();

  return (
    <Typography.Body4
      $fontWeight="bold"
      style={[styles.eyebrow, {color: theme.text.label}, style]}
    >
      {children}
    </Typography.Body4>
  );
}

export function StoryHeader({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  const {theme} = useTheme();

  return (
    <View style={styles.header}>
      <Typography.Heading4
        accessibilityRole="header"
        style={[styles.title, {color: theme.text.basic}]}
      >
        {title}
      </Typography.Heading4>
      <Typography.Body2 style={[styles.description, {color: theme.text.label}]}>
        {description}
      </Typography.Body2>
    </View>
  );
}

export function StoryCanvas({children, style}: StoryChildrenProps) {
  const {theme} = useTheme();
  const markAsPage = useContext(StoryPageContext);

  useLayoutEffect(() => {
    markAsPage?.();
  }, [markAsPage]);
  return (
    <ScrollView
      contentContainerStyle={[
        styles.canvas,
        {backgroundColor: theme.bg.basic},
        style,
      ]}
      showsVerticalScrollIndicator={false}
      style={[styles.scrollView, {backgroundColor: theme.bg.basic}]}
    >
      {children}
    </ScrollView>
  );
}

export function StoryStack({children, style}: StoryChildrenProps) {
  return <View style={[styles.stack, style]}>{children}</View>;
}

export function StoryRow({children, style}: StoryChildrenProps) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function StoryGrid({children, style}: StoryChildrenProps) {
  return <View style={[styles.grid, style]}>{children}</View>;
}

/**
 * One case of a story: a label and a line on what to look at, above a
 * bordered panel that holds the components.
 */
export function StorySection({
  children,
  description,
  label,
  style,
}: StoryChildrenProps & {description?: string; label: string}) {
  const {theme} = useTheme();

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeading}>
        <Typography.Body2
          $fontWeight="bold"
          accessibilityRole="header"
          style={[styles.label, {color: theme.text.basic}]}
        >
          {label}
        </Typography.Body2>
        {description ? (
          <Typography.Body3
            style={[styles.sectionDescription, {color: theme.text.label}]}
          >
            {description}
          </Typography.Body3>
        ) : null}
      </View>
      <View
        style={[
          styles.panel,
          {backgroundColor: theme.bg.basic, borderColor: theme.role.border},
          style,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

export function StorySpecimen({
  children,
  label,
  style,
  value,
}: StoryChildrenProps & {label: string; value?: string}) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.specimen,
        {
          backgroundColor: theme.bg.basic,
          borderColor: theme.role.border,
        },
        style,
      ]}
    >
      <View style={styles.specimenContent}>{children}</View>
      <View style={[styles.specimenMeta, {borderTopColor: theme.role.border}]}>
        <Typography.Body3
          $fontWeight="bold"
          style={[styles.specimenLabel, {color: theme.text.basic}]}
        >
          {label}
        </Typography.Body3>
        {value ? (
          <Typography.Body4
            style={[styles.specimenValue, {color: theme.text.label}]}
          >
            {value}
          </Typography.Body4>
        ) : null}
      </View>
    </View>
  );
}

export function StorySurface({children, style}: StoryChildrenProps) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: theme.bg.basic,
          borderColor: theme.role.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function StoryText({
  children,
  color,
}: {
  children: ReactNode;
  /** For text on a colored surface; the page text color otherwise. */
  color?: string;
}) {
  const {theme} = useTheme();

  return (
    <Typography.Body2 style={[styles.text, {color: color ?? theme.text.basic}]}>
      {children}
    </Typography.Body2>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flexGrow: 1,
    gap: 32,
    paddingBottom: 40,
    width: '100%',
  },
  scrollView: {
    width: '100%',
  },
  eyebrow: {
    letterSpacing: 0.8,
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  header: {
    gap: 8,
    maxWidth: 680,
  },
  title: {
    letterSpacing: -0.4,
  },
  description: {
    lineHeight: 24,
  },
  stack: {
    gap: 16,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  grid: {
    alignItems: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  section: {
    gap: 12,
  },
  sectionHeading: {
    gap: 2,
    maxWidth: 680,
  },
  label: {
    letterSpacing: -0.2,
  },
  sectionDescription: {
    lineHeight: 20,
  },
  panel: {
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    padding: 20,
  },
  specimen: {
    borderRadius: 12,
    borderWidth: 1,
    // Wide enough that a control in a specimen keeps its labels whole.
    flexBasis: 300,
    flexGrow: 1,
    minWidth: 260,
    overflow: 'hidden',
  },
  specimenContent: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 112,
    padding: 20,
  },
  specimenMeta: {
    borderTopWidth: 1,
    gap: 2,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  specimenLabel: {
    lineHeight: 18,
  },
  specimenValue: {
    lineHeight: 17,
  },
  surface: {
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    padding: 20,
  },
  text: {
    lineHeight: 22,
  },
});
