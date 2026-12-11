import {matchesSearch, searchNeedle} from './search';

describe('searchNeedle', () => {
  it('drops the spaces around the text and the case', () => {
    expect(searchNeedle('  KoRea ')).toBe('korea');
    expect(searchNeedle('   ')).toBe('');
  });
});

describe('matchesSearch', () => {
  it('matches everything with an empty needle', () => {
    expect(matchesSearch('', 'South Korea')).toBe(true);
    expect(matchesSearch('')).toBe(true);
  });

  it('finds the needle anywhere in a field, whatever its case', () => {
    expect(matchesSearch('kor', 'South Korea')).toBe(true);
    expect(matchesSearch('jp', 'Japan', 'JP')).toBe(true);
    expect(matchesSearch('fr', 'Japan', 'JP')).toBe(false);
  });
});
