import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import type {StorybookConfig} from '@storybook/react-webpack5';
import webpack from 'webpack';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const root = path.resolve(__dirname, '..');
const {exampleSources} = require('../scripts/example-source.js') as {
  exampleSources: (root: string) => Record<string, string>;
};
const {pageTypeReference} = require('../scripts/type-reference.js') as {
  pageTypeReference: (root: string) => Record<string, unknown>;
};

const config: StorybookConfig = {
  stories: [
    '../src/docs/**/*.mdx',
    '../src/docs/**/*.stories.@(js|jsx|ts|tsx)',
    '../src/components/**/*.stories.@(js|jsx|ts|tsx)',
  ],

  storySorts: [
    {
      order: [
        'Getting started',
        ['Overview', 'Installation', 'Usage', 'Supported versions'],
        'Customization',
        ['Customizing a component', 'Theming', 'Responsive layout'],
        'Guides',
        [
          'Accessibility',
          'Performance',
          'Benchmark',
          'ReorderableList',
          'AlertDialog custom slots',
          'Migrating from 0.9 to 1.0',
          'Versioning',
        ],
        'Foundations',
        ['Colors', 'Typography'],
        'Actions',
        'Inputs',
        'Charts',
        'Feedback',
        'Display',
        'Media',
        'System',
        'Releases',
        ['1.1.1', '1.1.0', '1.0.0', '0.8.0', '0.7.0', '0.7 engineering notes'],
      ],
    },
  ],

  addons: [
    '@storybook/addon-links',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-react-native-web',
    '@storybook/addon-webpack5-compiler-babel',
    '@chromatic-com/storybook',
  ],

  framework: {
    name: '@storybook/react-webpack5',
    options: {},
  },

  docs: {
    defaultName: 'Docs',
  },

  webpackFinal: async (config) => {
    // Add fallback for Node.js modules that are not available in the browser
    config.resolve = config.resolve || {};
    config.resolve.fallback = {
      ...config.resolve.fallback,
      console: false, // Disable console polyfill for @testing-library/react-native
      fs: false,
      path: false,
      os: false,
    };

    config.plugins = config.plugins || [];
    config.plugins.push(
      new webpack.DefinePlugin({
        'process.env.EXPO_OS': JSON.stringify('web'),
        // The component page prints the source of each `*.example.tsx`.
        __CPK_EXAMPLE_SOURCES__: webpack.DefinePlugin.runtimeValue(
          () => JSON.stringify(exampleSources(root)),
          {contextDependencies: [path.join(root, 'src', 'components')]},
        ),
        // The tables under "Types" on a component page. Read once: the
        // development server shows a changed type after a restart.
        __CPK_TYPE_REFERENCE__: JSON.stringify(pageTypeReference(root)),
      }),
      // @storybook/addon-react-native-web compiles project code with
      // @react-native/babel-preset, whose async transform calls a global
      // `regeneratorRuntime` that React Native installs and browsers do not.
      new webpack.ProvidePlugin({
        regeneratorRuntime: 'regenerator-runtime',
      }),
      new webpack.NormalModuleReplacementPlugin(
        /^node:async_hooks$/,
        path.resolve(__dirname, 'async-hooks-shim.mjs'),
      ),
      new webpack.ContextReplacementPlugin(
        /src[\\/]components$/,
        /^\.\/.*\.stories\.(?:js|jsx|ts|tsx)$/,
      ),
      // The tests beside the pages are not part of the site, and one of them
      // imports a test renderer that needs Node's `util`.
      new webpack.ContextReplacementPlugin(
        /src[\\/]docs$/,
        /^\.\/.*\.(?:mdx|stories\.(?:js|jsx|ts|tsx))$/,
      ),
    );

    // Alias react-dom to shim that polyfills findDOMNode (removed in React 19,
    // still needed by react-native-web@0.21.x)
    config.resolve.alias = {
      ...config.resolve.alias,
      'react-dom$': path.resolve(__dirname, 'react-dom-shim.js'),
      // react-native-svg 15.16 imports React Native's asset registry, which
      // React Native 0.88 no longer installs. On web the registry Metro and
      // react-native-web share is react-native-web's own.
      '@react-native/assets-registry/registry': path.resolve(
        __dirname,
        '../node_modules/react-native-web/dist/modules/AssetRegistry',
      ),
    };

    // Expo/RN packages that contain class properties syntax and need babel transpilation
    const transpileModules = [
      '@expo/vector-icons',
      'expo-asset',
      'expo-modules-core',
      'expo-font',
      // <Calendar> is the first component to use Reanimated. Its published
      // ESM build ships class properties, which webpack cannot parse on its
      // own, and its worklets need the Reanimated babel plugin.
      'react-native-reanimated',
      'react-native-drax',
      'react-native-gesture-handler',
      // <DonutChart> and <LineChart> draw with react-native-svg, whose web
      // build also ships class properties.
      'react-native-svg',
      'react-native-worklets',
      '@shopify/flash-list',
    ];

    config.module = config.module || {};
    config.module.rules = config.module.rules || [];
    config.module.rules.push({
      test: /\.(js|jsx|ts|tsx)$/,
      include: transpileModules.map((mod) =>
        path.resolve(__dirname, '../node_modules', mod),
      ),
      use: {
        loader: require.resolve('babel-loader'),
        options: {
          babelrc: false,
          configFile: false,
          presets: [
            ['@babel/preset-env', {modules: false}],
            ['@babel/preset-react', {runtime: 'automatic'}],
            '@babel/preset-typescript',
          ],
          plugins: [
            'babel-plugin-react-native-web',
            'react-native-reanimated/plugin',
          ],
        },
      },
    });

    return config;
  },
};

export default config;
