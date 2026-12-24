import type { BarcodeScanningResult } from 'expo-camera';

/**
 * On Android `data` is a display version: for a Wi-Fi code it is not the full text.
 * `raw` is what the code really holds, but arrives as the word "null" when missing.
 */
export function decodedText({ data, raw }: BarcodeScanningResult): string {
  return raw === undefined || raw === null || raw === 'null' ? data : raw;
}

export function nearestToCentre(
  results: BarcodeScanningResult[],
  width: number,
  height: number
): BarcodeScanningResult | null {
  const distance = ({ cornerPoints: points }: BarcodeScanningResult) => {
    if (!points?.length) return Infinity;
    const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    return Math.hypot(x - width / 2, y - height / 2);
  };
  return results.reduce<BarcodeScanningResult | null>(
    (best, next) => (best === null || distance(next) < distance(best) ? next : best),
    null
  );
}
