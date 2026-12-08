import type {Preview} from '@storybook/react';

import {ComponentPage} from './ComponentPage';
import {cpkStorybookTheme} from './theme';
import './preview.css';

const viewports = {
  compactMobile: {
    name: 'Compact mobile',
    styles: {height: '568px', width: '320px'},
    type: 'mobile',
  },
  mobile: {
    name: 'Mobile',
    styles: {height: '844px', width: '390px'},
    type: 'mobile',
  },
  tablet: {
    name: 'Tablet',
    styles: {height: '1024px', width: '768px'},
    type: 'tablet',
  },
  desktop: {
    name: 'Desktop',
    styles: {height: '900px', width: '1440px'},
    type: 'desktop',
  },
};

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
    },
    controls: {
      expanded: true,
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
      sort: 'requiredFirst',
    },

    backgrounds: {
      options: {
        light: {name: 'Light', value: '#ffffff'},
        paper: {name: 'Paper', value: '#EDEDED'},
        dark: {name: 'Dark', value: '#1B1B1B'},
      },
    },

    docs: {
      page: ComponentPage,
      source: {
        state: 'closed',
      },
      theme: cpkStorybookTheme,
      toc: {headingSelector: 'h2, h3'},
    },

    layout: 'fullscreen',

    viewport: {options: viewports},
  },

  initialGlobals: {
    backgrounds: {value: 'light'},
    theme: 'light',
  },

  globalTypes: {
    theme: {
      name: 'Theme',
      description: 'Global theme for components',
      toolbar: {
        icon: 'paintbrush',
        items: [
          {value: 'light', title: 'Light'},
          {value: 'dark', title: 'Dark'},
        ],
        title: 'Theme',
        dynamicTitle: true,
      },
    },
  },

  tags: ['autodocs'],
};

export default preview;
