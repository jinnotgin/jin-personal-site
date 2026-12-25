import type { Spot } from '@/lib/revealLoop'
import type { Rgb } from '@/lib/tuner'

/**
 * A photo that is also a halftone of itself. Where the photo spreads, each dot takes the
 * photo's colours and grows until it meets its neighbours.
 */
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FRAG = `precision highp float;
uniform float uRes, uCell, uSpread; uniform vec2 uCentre; uniform vec3 uBg, uInk;
uniform sampler2D uSignal, uPhoto;
const mat2 ROT = mat2(.7071, .7071, -.7071, .7071);

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes - gl_FragCoord.y);
  vec2 g = ROT * px / uCell;
  vec2 cell = floor(g) + .5;
  vec2 q = (cell * uCell) * ROT;

  // At 1 this passes 1 even in the corner furthest from the centre.
  float real = clamp(uSpread * 3.2 - distance(q / uRes, uCentre) * 1.5, 0., 1.);
  float amt = max(texture2D(uSignal, clamp(q / uRes, 0., 1.)).r, .012);
  float r = mix(.74 * sqrt(amt), .86, smoothstep(0., 1., real)) * uCell;
  float a = smoothstep(r + .75, r - .75, length(g - cell) * uCell);

  vec3 photo = texture2D(uPhoto, px / uRes).rgb;
  vec3 ground = mix(uBg, photo, smoothstep(.75, 1., real));
  vec3 mark = mix(uInk, photo, smoothstep(0., .45, real));
  gl_FragColor = vec4(mix(ground, mark, a), 1.);
}`

/** Dots across the picture: enough to keep a face at any size. */
const DOTS = 64

export class SignalPortrait {
	private canvas: HTMLCanvasElement
	private gl: WebGLRenderingContext
	private pictures: { signal: HTMLImageElement; photo: HTMLImageElement }
	private at: Record<string, WebGLUniformLocation | null> = {}

	private constructor(
		canvas: HTMLCanvasElement,
		gl: WebGLRenderingContext,
		pictures: SignalPortrait['pictures'],
	) {
		this.canvas = canvas
		this.gl = gl
		this.pictures = pictures
		this.setup()
	}

	/** Null when WebGL is unavailable: the page then shows the photo by itself. */
	static create(canvas: HTMLCanvasElement, pictures: SignalPortrait['pictures']) {
		const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
		return gl ? new SignalPortrait(canvas, gl, pictures) : null
	}

	/** Also needed again after the browser has dropped and restored the context. */
	setup() {
		const gl = this.gl
		const program = gl.createProgram()!
		for (const [type, source] of [
			[gl.VERTEX_SHADER, VERT],
			[gl.FRAGMENT_SHADER, FRAG],
		] as const) {
			const shader = gl.createShader(type)!
			gl.shaderSource(shader, source)
			gl.compileShader(shader)
			gl.attachShader(program, shader)
		}
		gl.linkProgram(program)
		gl.useProgram(program)
		gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
		const p = gl.getAttribLocation(program, 'p')
		gl.enableVertexAttribArray(p)
		gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
		for (const name of [
			'uRes',
			'uCell',
			'uSpread',
			'uCentre',
			'uBg',
			'uInk',
			'uSignal',
			'uPhoto',
		]) {
			this.at[name] = gl.getUniformLocation(program, name)
		}
		;[this.pictures.signal, this.pictures.photo].forEach((picture, unit) => {
			gl.activeTexture(gl.TEXTURE0 + unit)
			gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture)
		})
		gl.uniform1i(this.at.uSignal!, 0)
		gl.uniform1i(this.at.uPhoto!, 1)
	}

	/** `size` is in device pixels. */
	draw(size: number, spread: number, centre: Spot, bg: Rgb, ink: Rgb) {
		const { gl, at, canvas } = this
		if (canvas.width !== size) canvas.width = canvas.height = size
		gl.viewport(0, 0, size, size)
		gl.uniform1f(at.uRes!, size)
		gl.uniform1f(at.uCell!, size / DOTS)
		gl.uniform1f(at.uSpread!, spread)
		gl.uniform2f(at.uCentre!, ...centre)
		gl.uniform3f(at.uBg!, ...bg)
		gl.uniform3f(at.uInk!, ...ink)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}

	/** Browsers allow only a few contexts at once, so give this one back. */
	dispose() {
		this.gl.getExtension('WEBGL_lose_context')?.loseContext()
	}
}
