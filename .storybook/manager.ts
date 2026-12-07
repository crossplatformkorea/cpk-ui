import {addons} from 'storybook/manager-api';

import {cpkStorybookTheme} from './theme';

addons.setConfig({
  layout: {
    panelPosition: 'right',
    showToolbar: true,
  },
  ui: {
    enableShortcuts: true,
  },
  theme: cpkStorybookTheme,
});
