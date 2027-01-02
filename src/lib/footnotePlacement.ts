/** Gap between the reference and its card. */
const GAP = 8
/** Least space kept between the card and the window's edges. */
const EDGE = 16
/** The sticky site header covers this much of the top. */
const HEADER = 76
const MIN_HEIGHT = 96

interface Anchor {
	left: number
	top: number
	bottom: number
	width: number
}
interface Size {
	width: number
	height: number
}

/**
 * Where a footnote card goes, in window coordinates. Above by default, as that
 * covers words already read; below when it does not fit there.
 */
export function placeFootnote(anchor: Anchor, card: Size, viewport: Size) {
	const above = anchor.top - GAP - HEADER
	const below = viewport.height - anchor.bottom - GAP - EDGE
	const side = card.height <= above || above >= below ? 'above' : 'below'
	const maxHeight = Math.max(side === 'above' ? above : below, MIN_HEIGHT)
	const height = Math.min(card.height, maxHeight)
	const centred = anchor.left + anchor.width / 2 - card.width / 2
	const furthest = viewport.width - card.width - EDGE
	return {
		side: side as 'above' | 'below',
		left: Math.max(EDGE, Math.min(centred, furthest)),
		top: side === 'above' ? anchor.top - GAP - height : anchor.bottom + GAP,
		maxHeight,
	}
}
