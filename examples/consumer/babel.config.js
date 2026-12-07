module.exports = (api) => {
  api.cache(true);

  return {
    presets: ['babel-preset-expo'],
    plugins: [
      ['babel-plugin-kstyled', {strict: true}],
      'react-native-reanimated/plugin',
    ],
  };
};
