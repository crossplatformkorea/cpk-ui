import type {StorybookConfig} from '@storybook/react-native';

// Actions, Backgrounds and Controls are built into @storybook/react-native 11.
const main: StorybookConfig = {
  stories: ['../src/components/**/*.stories.?(ts|tsx|js|jsx)'],
};

export default main;
