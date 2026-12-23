import {LANGUAGE_REGION, resolveWeekStart} from './utils';

describe('[Calendar] resolveWeekStart', () => {
  it.each([
    // Regions that an older CLDR table put on another day.
    ['zh-CN', 1],
    ['es-AR', 1],
    ['es-CL', 1],
    ['ar-AE', 1],
    ['pt-PT', 0],
    ['ar-SA', 0],
    ['ur-PK', 0],
    ['bn-BD', 0],
    ['dv-MV', 5],
    // Only a language: its most likely region decides.
    ['hi', 0],
    ['ur', 0],
    ['fa', 6],
    ['dv', 5],
    // The rest.
    ['en-US', 0],
    ['ko-KR', 0],
    ['ja-JP', 0],
    ['pt-BR', 0],
    ['en-GB', 1],
    ['de-DE', 1],
    ['fr-FR', 1],
    ['ar-EG', 6],
    ['fa-IR', 6],
  ])('starts the week of %s on day %i', (locale, day) => {
    expect(resolveWeekStart(locale)).toBe(day);
  });

  it('reads the region past a script and in the underscore form', () => {
    expect(resolveWeekStart('zh-Hant-TW')).toBe(0);
    expect(resolveWeekStart('zh_CN')).toBe(1);
  });

  describe('where the runtime knows less', () => {
    const {Locale} = Intl;

    afterEach(() => {
      Object.defineProperty(Intl, 'Locale', {
        configurable: true,
        value: Locale,
        writable: true,
      });
    });

    it.each(Object.keys(LANGUAGE_REGION))(
      'starts the week of %s on the same day without Intl.Locale',
      (language) => {
        const expected = resolveWeekStart(language);

        Object.defineProperty(Intl, 'Locale', {
          configurable: true,
          value: undefined,
          writable: true,
        });

        expect(resolveWeekStart(language)).toBe(expected);
      },
    );
  });
});
