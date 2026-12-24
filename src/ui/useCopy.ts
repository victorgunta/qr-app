import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';

/** Copies `text` exactly as given. `copied` stays true for two seconds afterwards. */
export function useCopy(text: string) {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    if (copiedText === null) return;
    const timer = setTimeout(() => setCopiedText(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedText]);

  const copy = () =>
    Clipboard.setStringAsync(text).then(
      () => setCopiedText(text),
      () => {}
    );
  return { copied: copiedText === text, copy };
}
