import type { CSSProperties } from 'react';

/**
 * Product grids that fill the row whatever the number of products.
 *
 * Columns are never narrower than `--card-min` (set per breakpoint in the grid's classes)
 * and never more than `count` per row, so 3 products fill the row as 3 wide cards and the
 * grid grows to 4, 5, 6 columns as the admin adds more, without empty space on the right.
 * `auto-fill` (not auto-fit) keeps the column width stable when a filter shows fewer items.
 *
 * The grid element needs `--grid-gap` and `--card-min` CSS variables plus `gap-[var(--grid-gap)]`.
 * A single product is laid out as half a row rather than one giant full-width card.
 */
export function adaptiveGridStyle(count: number): CSSProperties {
  const n = Math.max(count, 2);
  return {
    gridTemplateColumns: `repeat(auto-fill, minmax(max(var(--card-min), calc((100% - ${n - 1} * var(--grid-gap)) / ${n})), 1fr))`,
  };
}
