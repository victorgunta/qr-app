import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/** Opens or closes a screen once, however quickly the button is tapped again. */
export function useLeave() {
  const left = useRef(false);
  useFocusEffect(
    useCallback(() => {
      left.current = false;
    }, [])
  );
  return useCallback((go: () => void) => {
    if (left.current) return;
    go();
    left.current = true;
  }, []);
}
