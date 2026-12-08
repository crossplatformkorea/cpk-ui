import React, {
  useEffect,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import {
  DocsContainer,
  type DocsContainerProps,
} from '@storybook/addon-docs/blocks';
import {GLOBALS_UPDATED} from 'storybook/internal/core-events';

import {
  initialSiteTheme,
  siteThemeOf,
  siteThemes,
  type SiteThemeType,
} from './theme';

let current: SiteThemeType = initialSiteTheme();

/**
 * Draws a documentation page in the theme the toolbar's Theme switch selects,
 * and tells the stylesheet through `data-cpk-theme` on the document.
 */
export function SiteDocsContainer({
  children,
  context,
}: PropsWithChildren<DocsContainerProps>): ReactElement {
  const [type, setType] = useState(current);

  useEffect(() => {
    const follow = ({globals}: {globals: {theme?: unknown}}): void => {
      current = siteThemeOf(globals);
      setType(current);
    };

    context.channel.on(GLOBALS_UPDATED, follow);

    return () => context.channel.off(GLOBALS_UPDATED, follow);
  }, [context.channel]);

  useEffect(() => {
    document.documentElement.dataset.cpkTheme = type;
  }, [type]);

  return (
    <DocsContainer context={context} theme={siteThemes[type]}>
      {children}
    </DocsContainer>
  );
}
