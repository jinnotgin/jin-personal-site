import { ref } from 'vue'

/** Where the dial was left, so coming back to the homepage finds it there. */
export const lastTuned: { index: number | null } = { index: null }

/** Goes up when the site name is clicked, asking the receiver to show Jin again. */
export const homeCalls = ref(0)

export const callHome = () => {
	// From another page there is no receiver to ask yet, so forget where it was left.
	lastTuned.index = null
	homeCalls.value++
}
