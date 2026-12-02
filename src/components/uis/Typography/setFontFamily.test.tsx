import React from 'react';
import {Text} from 'react-native';

import {setFontFamily} from './Typography';

type Render = (
  props: object,
  ref: unknown,
) => React.ReactElement<{style?: unknown}>;
const patchable = Text as unknown as {render?: Render};

describe('[setFontFamily] native', () => {
  const originalRender = patchable.render;

  afterAll(() => {
    patchable.render = originalRender;
  });

  it('still applies the font to a host text element, as nested native Text renders', () => {
    // Nested native Text renders the host component directly, whose type is the string 'RCTText'.
    patchable.render = () =>
      React.createElement('RCTText', {style: {fontWeight: 'bold'}});
    setFontFamily({body: {normal: 'Body', bold: 'Body-Bold'}});

    const rendered = patchable.render?.({}, null);

    expect(rendered?.type).toBe('RCTText');
    expect(rendered?.props.style).toEqual([
      {fontFamily: 'Body-Bold', includeFontPadding: false},
      {fontWeight: 'bold'},
    ]);
  });
});
