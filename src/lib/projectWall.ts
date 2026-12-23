export type TileSize = '' | 'is-wide' | 'is-big'

/** Tiles in a row on a wide screen. */
const ACROSS = 4

/**
 * The size of a tile on a filtered wall. A last row left short would show as a
 * hole beside the edge-to-edge colour, so the newest projects take up the
 * spare cells: one wide tile fills one, two fill two, and a big one fills three.
 */
export function filteredTileSize(index: number, count: number): TileSize {
	const spare = (ACROSS - (count % ACROSS)) % ACROSS
	if (spare === 3) return index === 0 ? 'is-big' : ''
	return index < spare ? 'is-wide' : ''
}
