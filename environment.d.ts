declare module '*.svg' {
  import type {IconType} from './src/types';

  const content: IconType;
  export default content;
}

declare module '*.png' {
  import type {ImageSourcePropType} from 'react-native';

  const content: ImageSourcePropType;
  export default content;
}

declare module '*.jpg' {
  import type {ImageSourcePropType} from 'react-native';

  const content: ImageSourcePropType;
  export default content;
}

declare module 'jest-expo/jest-preset.js' {
  const preset: {setupFiles: string[]};
  export default preset;
}
