import {growFromContent} from './flex';

describe('growFromContent', () => {
  it('grows and shrinks from the width of the content by default', () => {
    expect(growFromContent(undefined)).toEqual({flexGrow: 1, flexShrink: 1});
    expect(growFromContent({width: 80})).toEqual({flexGrow: 1, flexShrink: 1});
  });

  it('steps aside for a `flex` of the caller, which it would win over', () => {
    expect(growFromContent({flex: 0, width: 80})).toBeUndefined();
    expect(growFromContent([{color: 'red'}, {flex: 2}])).toBeUndefined();
  });

  it('stays under a `flexGrow` of the caller, which replaces it anyway', () => {
    expect(growFromContent({flexGrow: 0})).toEqual({
      flexGrow: 1,
      flexShrink: 1,
    });
  });
});
