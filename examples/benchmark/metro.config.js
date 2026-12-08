const path = require('path');
const {getDefaultConfig} = require('expo/metro-config');

// The implementation to build: the name of a file in src/impls.
const implementation = process.env.BENCH_IMPL || 'plain';
const config = getDefaultConfig(__dirname);

// App.tsx imports `bench-implementation`. Only the chosen file is bundled.
config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.resolveRequest(
    context,
    moduleName === 'bench-implementation'
      ? path.join(__dirname, 'src', 'impls', implementation)
      : moduleName,
    platform,
  );

if (implementation === 'tamagui') {
  // The Tamagui compiler, set up as its Expo guide says.
  const {withTamagui} = require('@tamagui/metro-plugin');

  module.exports = withTamagui(config, {
    components: ['tamagui'],
    config: './tamagui.config.ts',
  });
} else {
  module.exports = config;
}
