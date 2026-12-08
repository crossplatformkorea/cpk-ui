import {defaultPadding, paddingOf} from './padding';

describe('paddingOf', () => {
  it('is zero without a style', () => {
    expect(paddingOf(undefined)).toEqual({vertical: 0, horizontal: 0});
  });

  it('adds up both edges of each axis', () => {
    expect(paddingOf({padding: 4})).toEqual({vertical: 8, horizontal: 8});
    expect(paddingOf({paddingVertical: 6, paddingHorizontal: 10})).toEqual({
      vertical: 12,
      horizontal: 20,
    });
    expect(
      paddingOf({
        paddingTop: 1,
        paddingBottom: 2,
        paddingLeft: 3,
        paddingRight: 4,
      }),
    ).toEqual({vertical: 3, horizontal: 7});
    expect(paddingOf({paddingStart: 5, paddingEnd: 6})).toEqual({
      vertical: 0,
      horizontal: 11,
    });
  });

  it('takes the smaller reading when logical and physical edges are mixed', () => {
    // Left to right the start is the left edge: 6 + 6. Right to left it is
    // the right edge, and the left edge keeps its 0: 6 + 0.
    expect(
      paddingOf({paddingStart: 6, paddingRight: 6, paddingLeft: 0}),
    ).toEqual({vertical: 0, horizontal: 6});
    expect(paddingOf({paddingEnd: 2, paddingHorizontal: 10})).toEqual({
      vertical: 0,
      horizontal: 12,
    });
  });

  it('lets an edge win over an axis and an axis over padding, in any order', () => {
    expect(
      paddingOf([
        {paddingTop: 6, paddingBottom: 6, paddingLeft: 0},
        {padding: 20, paddingVertical: 10},
      ]),
    ).toEqual({vertical: 12, horizontal: 20});
    expect(paddingOf([{paddingVertical: 10}, {padding: 2}])).toEqual({
      vertical: 20,
      horizontal: 4,
    });
  });

  it('reads the last value of a list for the same property', () => {
    expect(paddingOf([{paddingTop: 6}, {paddingTop: 0}])).toEqual({
      vertical: 0,
      horizontal: 0,
    });
  });

  it('counts a padding that is not in points as none', () => {
    expect(paddingOf({paddingTop: '10%', padding: 8})).toEqual({
      vertical: 8,
      horizontal: 16,
    });
  });
});

describe('defaultPadding', () => {
  const defaults = {top: 6, bottom: 6, left: 8, right: 0};
  const edges = {
    paddingTop: 6,
    paddingBottom: 6,
    paddingLeft: 8,
    paddingRight: 0,
  };

  it('is every default edge under a style that sets no padding', () => {
    expect(defaultPadding(defaults, undefined)).toEqual(edges);
    expect(defaultPadding(defaults, {margin: 4})).toEqual(edges);
  });

  it('keeps the default edges under a style that sets single edges', () => {
    // The edge in the style replaces the default one by coming after it.
    expect(defaultPadding(defaults, {paddingTop: 0})).toEqual(edges);
  });

  it('leaves the edges of an axis out when the style sets that axis', () => {
    expect(defaultPadding(defaults, {paddingVertical: 0})).toEqual({
      paddingLeft: 8,
      paddingRight: 0,
    });
    expect(defaultPadding(defaults, [{paddingHorizontal: 2}])).toEqual({
      paddingTop: 6,
      paddingBottom: 6,
    });
  });

  it('leaves every edge out when the style sets `padding`', () => {
    expect(defaultPadding(defaults, {padding: 0})).toEqual({});
  });

  it('gives the style the last word, read as React Native reads it', () => {
    const container = {padding: 0};

    expect(paddingOf([defaultPadding(defaults, container), container])).toEqual(
      {vertical: 0, horizontal: 0},
    );
  });
});
