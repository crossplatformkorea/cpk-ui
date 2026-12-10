import {defaultConfig} from '@tamagui/config/v6';
import {createTamagui} from 'tamagui';

// The default configuration of the Tamagui installation guide.
export const tamaguiConfig = createTamagui(defaultConfig);

export default tamaguiConfig;

export type Conf = typeof tamaguiConfig;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends Conf {}
}
