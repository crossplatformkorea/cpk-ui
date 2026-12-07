const path = require('path');
const {getDefaultConfig} = require('expo/metro-config');
const {withStorybook} = require('@storybook/react-native/metro/withStorybook');

const defaultConfig = getDefaultConfig(__dirname);

// Storybook 11 returns the config untouched when disabled; App.tsx only
// requires `.ondevice` behind EXPO_PUBLIC_STORYBOOK_ENABLED, which Expo inlines.
module.exports = withStorybook(defaultConfig, {
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true',
  configPath: path.resolve(__dirname, './.ondevice'),
});
