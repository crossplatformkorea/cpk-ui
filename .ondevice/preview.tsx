import type {Preview} from '@storybook/react';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },

    backgrounds: {
      options: {
        light: {name: 'Light', value: '#ffffff'},
        dark: {name: 'Dark', value: '#333333'},
      },
    },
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
        icon: 'circlehollow',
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
