import {
  contrastRatio,
  moreReadableOn,
  parseColor,
  relativeLuminance,
} from './contrast';

describe('contrast', () => {
  it('parses short hex, long hex and rgb()', () => {
    expect(parseColor('#fff')).toEqual({r: 255, g: 255, b: 255});
    expect(parseColor('#1CD66C')).toEqual({r: 28, g: 214, b: 108});
    expect(parseColor('rgba(0, 128, 255, 0.5)')).toEqual({
      r: 0,
      g: 128,
      b: 255,
    });
    expect(parseColor('limegreen')).toBeNull();
  });

  it('gives black and white the ends of the luminance scale', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1);
    expect(relativeLuminance('limegreen')).toBeNull();
  });

  it('computes the WCAG ratio in either order', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21);
    expect(contrastRatio('#1CD66C', '#FFFFFF')).toBeCloseTo(1.93, 1);
    expect(contrastRatio('#000000', '#1CD66C')).toBeGreaterThan(7);
    expect(contrastRatio('limegreen', '#FFFFFF')).toBeNull();
  });

  it('picks the more readable of two colours, and the first when it cannot tell', () => {
    expect(moreReadableOn('#000000', '#000000', '#FFFFFF')).toBe('#FFFFFF');
    expect(moreReadableOn('#FFFFFF', '#000000', '#FFFFFF')).toBe('#000000');
    expect(moreReadableOn('limegreen', '#000000', '#FFFFFF')).toBe('#000000');
  });
});
