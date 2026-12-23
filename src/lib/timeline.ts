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

/** Where a year on the scale leads: the last role begun that year, or else what was happening then. */
export function roleForYear(roles: Span[], year: number): number {
	let begun = -1
	roles.forEach((r, i) => {
		if (Math.floor(r.start) === year && (begun < 0 || r.start > roles[begun]!.start)) begun = i
	})
	return begun < 0 ? roleAt(roles, year + 0.5) : begun
}
