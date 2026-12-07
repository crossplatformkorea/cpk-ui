import {renderHook} from '@testing-library/react-native';

import {useOptimizedStyles, useStyleArray} from './useOptimizedStyles';

describe('[hooks] useOptimizedStyles', () => {
  it('rebuilds styles only when a dependency changes', () => {
    const factory = jest.fn((color: string) => ({text: {color}}));
    const {result, rerender} = renderHook(
      ({color}: {color: string}) =>
        useOptimizedStyles(() => factory(color), [color]),
      {initialProps: {color: 'red'}},
    );
    const first = result.current;

    rerender({color: 'red'});
    expect(result.current).toBe(first);
    expect(factory).toHaveBeenCalledTimes(1);

    rerender({color: 'blue'});
    expect(result.current).toEqual({text: {color: 'blue'}});
    expect(factory).toHaveBeenCalledTimes(2);
  });

  it('keeps a style array identity until a dependency changes', () => {
    const {result, rerender} = renderHook(
      ({size}: {size: number}) =>
        useStyleArray([{width: size}, {height: size}], [size]),
      {initialProps: {size: 10}},
    );
    const first = result.current;

    rerender({size: 10});
    expect(result.current).toBe(first);

    rerender({size: 20});
    expect(result.current).toEqual([{width: 20}, {height: 20}]);
  });
});
