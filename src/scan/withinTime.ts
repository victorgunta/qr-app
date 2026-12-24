/** Gives up on work that never answers. An answer that comes too late goes to `onLate`. */
export function withinTime<T>(work: Promise<T>, ms: number, onLate: (value: T) => void) {
  return new Promise<T>((resolve, reject) => {
    let over = false;
    const timer = setTimeout(() => {
      over = true;
      reject(new Error('No answer in time'));
    }, ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        if (over) onLate(value);
        else resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
