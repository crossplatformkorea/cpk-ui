import {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo} from 'react-native';

/**
 * Whether the system asks for reduced motion. It reads React Native's own
 * setting, so a component that only needs this answer does not have to load
 * an animation library for it.
 *
 * The first render reports `false`; the setting arrives right after.
 */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
  const currentRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    // Only ever schedules a render when the setting actually differs.
    const apply = (enabled: boolean): void => {
      if (!mounted || currentRef.current === enabled) {
        return;
      }

      currentRef.current = enabled;
      setReduceMotion(enabled);
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then(apply)
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      apply,
    );

    return () => {
      mounted = false;
      // react-native-web returns no subscription where `matchMedia` is
      // missing, as in a server render.
      subscription?.remove();
    };
  }, []);

  return reduceMotion;
}
