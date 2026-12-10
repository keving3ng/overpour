/**
 * Returns the item at `index`, or throws when there is none. Replaces `items[index]` where the index must be valid.
 * @template T
 * @param {T[]} items
 * @param {number} index
 * @returns {T}
 */
export function itemAt(items, index) {
  const item = items[index];
  if (item === undefined) throw new Error(`No item at index ${index}`);
  return item;
}
