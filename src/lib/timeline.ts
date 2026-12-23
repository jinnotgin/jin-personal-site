export interface Span {
	start: number
	end: number
}

/**
 * The role a point on the timeline refers to: the shortest one covering it,
 * so a job wins over work that ran alongside it, or else the nearest.
 */
export function roleAt(roles: Span[], year: number): number {
	const gap = (r: Span) => Math.max(r.start - year, year - r.end, 0)
	let best = 0
	roles.forEach((r, i) => {
		const b = roles[best]!
		const closer = gap(r) - gap(b)
		if (closer < 0 || (closer === 0 && r.end - r.start < b.end - b.start)) best = i
	})
	return best
}
