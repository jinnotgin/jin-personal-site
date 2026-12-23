import { watch, type Ref } from 'vue'

/**
 * Tells a page whether its coloured block is still behind the site header, so
 * the header can wear that colour only while it is. `first` marks the opening
 * report: a page restored part-way down should change at once, without easing.
 */
export function useHeaderOver(
	block: Readonly<Ref<HTMLElement | null>>,
	tell: (over: boolean, first: boolean) => void,
) {
	watch(
		block,
		(el, _, onCleanup) => {
			if (!el) return
			const headerHeight = document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0
			let first = true
			const observer = new IntersectionObserver(
				(entries) => {
					tell(entries[entries.length - 1]!.isIntersecting, first)
					first = false
				},
				{ rootMargin: `-${headerHeight}px 0px 0px 0px` },
			)
			observer.observe(el)
			onCleanup(() => observer.disconnect())
		},
		{ flush: 'post' },
	)
}
