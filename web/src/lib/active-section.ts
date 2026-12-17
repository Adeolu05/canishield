// Which section of a long page is being read. Pure, for tests.

/**
 * The section being read: the last one whose heading has passed the reading
 * line. Short sections at the end of a page can never reach that line, so the
 * last stretch of scrolling is shared out among them instead: each still gets
 * its turn, and the last one is marked at the bottom of the page.
 *
 * `tops` are the headings' distances from the top of the window, `scrollY` how
 * far the page is scrolled and `maxScroll` how far it can scroll.
 */
export function activeSection(tops: number[], readLine: number, scrollY: number, maxScroll: number): number {
  const n = tops.length;
  if (n === 0) return -1;
  // The scroll position at which each heading reaches the reading line.
  const at = tops.map((top) => top + scrollY - readLine);
  const firstOut = at.findIndex((a) => a > maxScroll);
  if (firstOut !== -1) {
    const start = Math.max(0, Math.min(firstOut > 0 ? at[firstOut - 1] : 0, maxScroll));
    const share = n - firstOut;
    for (let i = firstOut; i < n; i++) at[i] = start + ((maxScroll - start) * (i - firstOut + 1)) / share;
  }
  let active = 0;
  at.forEach((a, i) => {
    if (a <= scrollY + 0.5) active = i;
  });
  return active;
}
