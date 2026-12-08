import 'react-native-gesture-handler/jestSetup';

// Worklets 0.13 resolves to its web runtime in Jest, and Gesture Handler 3
// asks it for the UI runtime on import, which the web runtime throws for.
jest.mock('react-native-worklets', () =>
  require('react-native-worklets/src/mock'),
);

process.env.EXPO_OS = 'ios';

Object.assign(globalThis, {__reanimatedWorkletInit: jest.fn()});
