/** Static between stations and a soft two-note tone on each one. Off until asked for. */
export class TunerSound {
	private ctx: AudioContext
	private hiss: GainNode
	private tone: GainNode
	private voices: OscillatorNode[]

	constructor() {
		const ctx = (this.ctx = new AudioContext())
		const seconds = 2
		const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
		const samples = buffer.getChannelData(0)
		for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
		const noise = ctx.createBufferSource()
		noise.buffer = buffer
		noise.loop = true
		const band = ctx.createBiquadFilter()
		band.type = 'bandpass'
		band.frequency.value = 1700
		band.Q.value = 0.5
		this.hiss = ctx.createGain()
		this.hiss.gain.value = 0
		noise.connect(band).connect(this.hiss).connect(ctx.destination)
		noise.start()

		this.tone = ctx.createGain()
		this.tone.gain.value = 0
		this.tone.connect(ctx.destination)
		this.voices = [0, 1].map(() => {
			const osc = ctx.createOscillator()
			osc.type = 'sine'
			osc.connect(this.tone)
			osc.start()
			return osc
		})
	}

	update(station: number, signal: number) {
		const scale = [0, 2, 4, 7, 9]
		const semitone = scale[station % 5]! + 12 * Math.floor((station % 10) / 5)
		const root = 196 * 2 ** (semitone / 12)
		const now = this.ctx.currentTime
		this.voices[0]!.frequency.setTargetAtTime(root, now, 0.03)
		this.voices[1]!.frequency.setTargetAtTime(root * 1.5, now, 0.03)
		this.hiss.gain.setTargetAtTime((1 - signal) * 0.09, now, 0.04)
		this.tone.gain.setTargetAtTime(signal ** 3 * 0.022, now, 0.12)
	}

	close() {
		void this.ctx.close()
	}
}
