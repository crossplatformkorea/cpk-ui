import type {Config} from '@jest/types';
import expoPreset from 'jest-expo/jest-preset.js';

process.env.TZ = 'Asia/Seoul';
process.env.EXPO_OS = 'ios';

const WEB_TEST = '\\.web\\.test\\.tsx?$';

const shared = {
  automock: false,
  clearMocks: true,
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
  modulePaths: ['<rootDir>'],
  moduleDirectories: ['node_modules'],
  moduleFileExtensions: ['js', 'ts', 'tsx', 'svg', 'png', 'json'],
  modulePathIgnorePatterns: [
    '<rootDir>/lib/',
    '<rootDir>/node_modules/',
    '<rootDir>/.history/',
  ],
  moduleNameMapper: {
    '\\.svg': '<rootDir>/__mocks__/svgMock.js',
    '.+\\.(css|style|less|sass|scss|png|jpg|ttf|woff|woff2)$': 'babel-jest',
  },
  cacheDirectory: '.jest/cache',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|@shopify/flash-list|cpk-ui|kstyled)',
  ],
  coveragePathIgnorePatterns: [
    '.example.',
    '__assets__',
    'stories',
    '/node_modules/',
  ],
} satisfies Config.InitialProjectOptions;

export default async (): Promise<Config.InitialOptions> => {
  return {
    // A floor a little under today's numbers (93.9% of lines, 86.5% of
    // branches). Codecov judges each change; this catches a slide.
    coverageThreshold: {
      global: {lines: 92, statements: 92, functions: 92, branches: 84},
    },
    projects: [
      {
        ...shared,
        displayName: 'native',
        preset: 'jest-expo',
        // Reanimated 4.7 / Worklets 0.13 resolve their JS-only modules in Jest
        // through this resolver; without it the mock loads the native module.
        resolver: 'react-native-reanimated/jest/resolver',
        testMatch: [
          '<rootDir>/src/**/__tests__/**/*.ts?(x)',
          '<rootDir>/src/**/?(*.)+(spec|test).ts?(x)',
        ],
        testPathIgnorePatterns: ['/node_modules/', WEB_TEST],
        setupFiles: [
          ...expoPreset.setupFiles,
          '<rootDir>/test/testSetup.ts',
          './node_modules/react-native-gesture-handler/jestSetup.js',
        ],
        setupFilesAfterEnv: ['./test/testSetupEnv.ts'],
        haste: {
          defaultPlatform: 'ios',
          platforms: ['android', 'ios', 'native'],
        },
      },
      {
        ...shared,
        // `*.web.test.tsx` render through react-native-web in jsdom. Jest 30's
        // jsdom `window` cannot be redefined, so React Native's native setup
        // (which redefines it) must not run for them.
        displayName: 'web',
        preset: 'jest-expo/web',
        testMatch: ['<rootDir>/src/**/*.web.test.ts?(x)'],
      },
    ],
  };
};
