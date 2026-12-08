import {GLOBALS_UPDATED, SET_GLOBALS} from 'storybook/internal/core-events';
import {addons} from 'storybook/manager-api';

import {
  initialSiteTheme,
  siteThemeOf,
  siteThemes,
  type SiteThemeType,
} from './theme';

/** manager-head.html reads the theme from `data-cpk-theme` on the document. */
function mark(type: SiteThemeType): void {
  document.documentElement.dataset.cpkTheme = type;
}

mark(initialSiteTheme());

addons.setConfig({
  layout: {
    panelPosition: 'right',
    showToolbar: true,
  },
  ui: {
    enableShortcuts: true,
  },
  theme: siteThemes[initialSiteTheme()],
});

// The Theme switch in the toolbar turns the components light or dark. The
// sidebar and the toolbar follow it, so the whole site is in one theme.
addons.register('cpk-ui/site-theme', (api) => {
  const follow = ({globals}: {globals: {theme?: unknown}}): void => {
    const type = siteThemeOf(globals);

    mark(type);
    addons.setConfig({theme: siteThemes[type]});
  };

  api.on(SET_GLOBALS, follow);
  api.on(GLOBALS_UPDATED, follow);
});
