export function centerTabScrollLeft(
  row: { clientWidth: number; scrollWidth: number },
  tab: { offsetLeft: number; offsetWidth: number },
): number {
  const max = Math.max(0, row.scrollWidth - row.clientWidth);
  const target = tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2;
  return Math.min(max, Math.max(0, target));
}
