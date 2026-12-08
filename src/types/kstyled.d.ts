import 'kstyled';
import {type CpkThemeBase} from '../utils/theme';

declare module 'kstyled' {
  // Module augmentation needs the interface form, members or not.
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  export interface DefaultTheme extends CpkThemeBase {}
}
