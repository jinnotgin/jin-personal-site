export interface Span {
	start: number
	end: number
}

/**
 * The job a year on the scale leads to: the last one begun that year, or else
 * the shortest one still running in it, or else the nearest in time.
 */
export function jobForYear(jobs: Span[], year: number): number {
	const indexes = jobs.map((_, i) => i)
	const begun = indexes
		.filter((i) => Math.floor(jobs[i]!.start) === year)
		.sort((a, b) => jobs[b]!.start - jobs[a]!.start)
	const running = indexes
		.filter((i) => jobs[i]!.start < year + 1 && jobs[i]!.end > year)
		.sort((a, b) => jobs[a]!.end - jobs[a]!.start - (jobs[b]!.end - jobs[b]!.start))
	const middle = year + 0.5
	const gap = (i: number) => Math.max(jobs[i]!.start - middle, middle - jobs[i]!.end)
	const nearest = [...indexes].sort((a, b) => gap(a) - gap(b))
	return begun[0] ?? running[0] ?? nearest[0]!
}
