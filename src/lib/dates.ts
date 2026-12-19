/**
 * Dates on the Résumé page are "YYYY-MM" strings (docs/06-content-model.md
 * §2): the precision a role or a qualification really has, and the value a
 * <time datetime> wants. These format them for display.
 */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * "2024-03" → "Mar 2024". Built from the parts, never from a Date, so no
 * timezone can shift an entry into the previous month.
 */
export function formatYearMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-");
  const name = MONTHS[Number(month) - 1];
  if (!year || !name) throw new Error(`Not a YYYY-MM date: "${yearMonth}"`);
  return `${name} ${year}`;
}

/**
 * The years a row spans, for the Résumé list: "2022 – 2024", "2024 – now"
 * for an entry with no end, and one year when it starts and ends in the same
 * year (or, with `single`, has only one date).
 */
export function formatYearRange(
  start: string,
  end?: string,
  single = false,
): string {
  const from = formatYearMonth(start).slice(-4);
  if (single) return from;
  if (!end) return `${from} – now`;
  const to = formatYearMonth(end).slice(-4);
  return from === to ? from : `${from} – ${to}`;
}
