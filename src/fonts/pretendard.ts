import type {CpkFont} from '../components/uis/Typography/fontFamilies';

/**
 * Pretendard in three weights, covering Latin and Hangul. Pass it to
 * `CpkProvider` to use it:
 *
 * ```tsx
 * import {pretendard} from 'cpk-ui/fonts/pretendard';
 *
 * <CpkProvider font={pretendard}>
 * ```
 *
 * It is not exported from the package root, so an app that does not import
 * this module does not ship the font files.
 */
export const pretendard: CpkFont = {
  files: {
    Pretendard: require('./pretendard/Pretendard-Regular.otf'),
    'Pretendard-Bold': require('./pretendard/Pretendard-Bold.otf'),
    'Pretendard-Thin': require('./pretendard/Pretendard-Thin.otf'),
  },
  families: {
    normal: 'Pretendard',
    thin: 'Pretendard-Thin',
    bold: 'Pretendard-Bold',
  },
};
