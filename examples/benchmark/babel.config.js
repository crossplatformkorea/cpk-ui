// Each implementation gets the Babel plugins its library documents, and no
// other library's.
const PLUGINS = {
  'cpk-ui': [['babel-plugin-kstyled', {strict: true}]],
  'cpk-ui-root': [['babel-plugin-kstyled', {strict: true}]],
  paper: ['react-native-paper/babel'],
};

module.exports = (api) => {
  const implementation = process.env.BENCH_IMPL || 'plain';

  api.cache.using(() => implementation);

  return {
    presets: ['babel-preset-expo'],
    plugins: PLUGINS[implementation] || [],
  };
};
