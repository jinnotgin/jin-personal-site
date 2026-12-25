import type { Rgb } from '@/lib/tuner'

/**
 * Draws a greyscale picture as a field of ink dots, with static mixed in
 * according to signal strength. One shader is behind every picture on the site.
 */
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uCell; uniform sampler2D uTex; uniform vec4 uRect;
uniform float uSig, uTime, uField, uBase, uPtrA; uniform vec3 uBg, uInk; uniform vec2 uPtr; uniform vec4 uQuiet; uniform float uFloor, uOver;

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const mat2 ROT = mat2(.7071, .7071, -.7071, .7071);

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 g = ROT * px / uCell;
  vec2 cell = floor(g) + .5;
  vec2 q = (cell * uCell) * ROT;

  // Weak signal pulls rows of the picture sideways, like a set losing its hold.
  float lost = 1. - uSig;
  float band = floor(q.y / (uCell * 5.));
  float slip = (hash(vec2(band, floor(uTime * 5.))) - .5) * lost * lost * uRect.z * .9;
  vec2 uv = (q + vec2(slip, 0.) - uRect.xy) / uRect.zw;
  vec2 inside = step(vec2(0.), uv) * step(uv, vec2(1.));
  float pic = texture2D(uTex, uv).r * inside.x * inside.y;

  // Static drifts between two random fields, so it seethes without strobing.
  float t = uTime * 5.; float k = fract(t); k = k * k * (3. - 2. * k);
  float n = mix(hash(cell + floor(t) * 17.), hash(cell + (floor(t) + 1.) * 17.), k);
  n = n * n * n * uField * (1. - .97 * smoothstep(uFloor - uCell * 6., uFloor, q.y));

  // Keep the dots off whatever is being read.
  vec2 lo = smoothstep(uQuiet.xy - uCell * 20., uQuiet.xy, q);
  vec2 hi = 1. - smoothstep(uQuiet.zw, uQuiet.zw + uCell * 20., q);
  float quiet = 1. - lo.x * lo.y * hi.x * hi.y;

  float amt = max(mix(n, pic, smoothstep(0., 1., uSig)), uBase);
  float d = distance(q, uPtr) / (uCell * 11.);
  amt += uPtrA * exp(-d * d) * (.1 + amt * .55);
  // A picture laid out around the words may pass beside them; static never does.
  amt = clamp(max(amt * quiet, pic * smoothstep(0., 1., uSig) * uOver), 0., 1.);

  float r = .74 * sqrt(amt) * uCell;
  float dist = length(g - cell) * uCell;
  float a = smoothstep(r + .75, r - .75, dist) * step(.0004, amt);
  gl_FragColor = vec4(mix(uBg, uInk, a), 1.);
}`

export interface Frame {
	/** Canvas size in device pixels. */
	width: number
	height: number
	cell: number
	/** Where the picture sits, in device pixels: x, y, width, height. */
	rect: [number, number, number, number]
	bg: Rgb
	ink: Rgb
	signal: number
	time: number
	/** How dense the static gets. */
	field?: number
	/** The smallest dot, which gives empty ground its texture. */
	base?: number
	/** A box the dots stay out of: left, top, right, bottom. */
	quiet?: [number, number, number, number]
	/** The picture keeps clear of the quiet box by itself, so it is not hidden there. */
	over?: boolean
	/** Static stops above this line, so controls below it stay readable. */
	floor?: number
	pointer?: { x: number; y: number; strength: number }
}

export class Halftone {
	readonly canvas: HTMLCanvasElement
	private gl: WebGLRenderingContext
	private at: Record<string, WebGLUniformLocation | null> = {}

	private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
		this.canvas = canvas
		this.gl = gl
		this.setup()
		canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
		canvas.addEventListener('webglcontextrestored', () => this.setup())
	}

	/** Null when WebGL is unavailable: the page then stays flat colour and text. */
	static create(canvas: HTMLCanvasElement): Halftone | null {
		const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
		return gl ? new Halftone(canvas, gl) : null
	}

	private setup() {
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
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
		for (const name of [
			'uRes', 'uCell', 'uRect', 'uSig', 'uTime', 'uField', 'uBase', 'uPtrA', 'uBg', 'uInk', 'uPtr', 'uQuiet', 'uFloor', 'uOver',
		]) {
			this.at[name] = gl.getUniformLocation(program, name)
		}
	}

	draw(picture: HTMLCanvasElement, f: Frame) {
		const { gl, at, canvas } = this
		if (canvas.width !== f.width || canvas.height !== f.height) {
			canvas.width = f.width
			canvas.height = f.height
		}
		gl.viewport(0, 0, f.width, f.height)
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
		gl.uniform2f(at.uRes!, f.width, f.height)
		gl.uniform1f(at.uCell!, f.cell)
		gl.uniform4f(at.uRect!, ...f.rect)
		gl.uniform1f(at.uSig!, f.signal)
		// Wrapped so the hash keeps its precision in tabs left open for hours.
		gl.uniform1f(at.uTime!, f.time % 200)
		gl.uniform1f(at.uField!, f.field ?? 0.75)
		gl.uniform1f(at.uBase!, f.base ?? 0)
		gl.uniform3f(at.uBg!, ...f.bg)
		gl.uniform3f(at.uInk!, ...f.ink)
		gl.uniform4f(at.uQuiet!, ...(f.quiet ?? ([-9e3, -9e3, -8e3, -8e3] as const)))
		gl.uniform1f(at.uFloor!, f.floor ?? 1e5)
		gl.uniform1f(at.uOver!, f.over ? 1 : 0)
		gl.uniform2f(at.uPtr!, f.pointer?.x ?? 0, f.pointer?.y ?? 0)
		gl.uniform1f(at.uPtrA!, f.pointer?.strength ?? 0)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}
}
