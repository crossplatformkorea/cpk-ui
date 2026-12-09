import {useCallback, useEffect, useRef, useState} from 'react';
import type {LayoutChangeEvent} from 'react-native';

import {isRTL, isRTLAt, subscribeToDirectionChanges} from '../utils/direction';

/**
 * Whether a view lays out right to left, read at the view itself. Pass the
 * returned callback to its `onLayout`. On the web a subtree can have its own
 * direction, and a `dir` that changes later is followed without a new
 * layout. Native has one direction for the whole app.
 */
export function useLayoutDirection(): [
  rtl: boolean,
  onLayout: (event: LayoutChangeEvent) => void,
] {
  const [rtl, setRtl] = useState(isRTL);
  const node = useRef<unknown>(undefined);

  useEffect(
    () =>
      subscribeToDirectionChanges(() => {
        setRtl(isRTLAt(node.current));
      }),
    [],
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    node.current = (event.nativeEvent as {target?: unknown}).target;
    setRtl(isRTLAt(node.current));
  }, []);

  return [rtl, onLayout];
}
