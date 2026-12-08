import {create} from 'storybook/theming/create';

export type SiteThemeType = 'light' | 'dark';

// The site is drawn in black, white and gray only, from cpk-ui's own neutral
// tokens (src/utils/colors.ts). Color on a page then always belongs to a
// component, never to the page around it.
const tones = {
  light: {
    ink: '#1B1B1B',
    label: '#4D4D4D',
    mist: '#EDEDED',
    app: '#F7F7F7',
    paper: '#FFFFFF',
    field: '#CCCCCC',
  },
  dark: {
    ink: '#FFFFFF',
    label: '#BEBEBE',
    mist: '#363636',
    app: '#1B1B1B',
    paper: '#242424',
    field: '#5C5C5C',
  },
};

const pretendard =
  '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif';

function siteTheme(type: SiteThemeType) {
  const tone = tones[type];

  return create({
    base: type,
    brandTitle: `<span style="font-family:'Pretendard Variable',Pretendard,sans-serif;font-size:19px;font-weight:800;letter-spacing:-0.02em;color:${tone.ink}">cpk-ui</span>`,
    brandUrl: 'https://github.com/crossplatformkorea/cpk-ui',
    brandTarget: '_blank',
    colorPrimary: tone.ink,
    // Storybook draws its active states in this color: the selected page,
    // a pressed tool, the current heading. Here that is the ink itself.
    colorSecondary: tone.ink,
    appBg: tone.app,
    appContentBg: tone.paper,
    appPreviewBg: tone.paper,
    appBorderColor: tone.mist,
    appBorderRadius: 10,
    fontBase: pretendard,
    fontCode:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    textColor: tone.ink,
    textInverseColor: tone.paper,
    textMutedColor: tone.label,
    barTextColor: tone.label,
    barSelectedColor: tone.ink,
    barHoverColor: tone.ink,
    barBg: tone.paper,
    buttonBg: tone.paper,
    buttonBorder: tone.mist,
    booleanBg: tone.mist,
    booleanSelectedBg: tone.paper,
    inputBg: tone.paper,
    inputBorder: tone.field,
    inputTextColor: tone.ink,
    inputBorderRadius: 8,
  });
}

export const siteThemes = {
  light: siteTheme('light'),
  dark: siteTheme('dark'),
};

/**
 * The theme the site opens in: the one the address names
 * (`globals=theme:dark`), or else the one the system asks for.
 */
export function initialSiteTheme(): SiteThemeType {
  const named = /[?&]globals=[^&]*\btheme:(light|dark)\b/.exec(
    decodeURIComponent(window.location.search),
  );

  if (named) return named[1] as SiteThemeType;

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** The site theme a `theme` global asks for. */
export function siteThemeOf(globals: {theme?: unknown}): SiteThemeType {
  return globals.theme === 'dark' ? 'dark' : 'light';
}
