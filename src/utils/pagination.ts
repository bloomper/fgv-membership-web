/** The page sizes offered under a table, as in `DataTable`. */
export const PAGE_SIZES = [10, 15, 20, 25, 30, 40, 50];

/** The page size in the address, or the default when it is missing or not one of the sizes offered. */
export function pageSizeOf(value: string | undefined, fallback: number): number {
  const size = Number(value);

  return PAGE_SIZES.includes(size) ? size : fallback;
}
