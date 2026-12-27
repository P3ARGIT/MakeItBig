import arm from './arm.json';

/**
 * Draws the arm. The render supplies the scene with all lamps off, and the light of twelve groups of lamps on skin, floor
 * and visitor, one group per colour channel of four pictures. The shader adds them up in linear light, so what moves here is
 * real bounced light. A second layer of small ellipses gives every lamp its own brightness inside its group.
 * The same sum is `lit()` in scripts/visuals/publish.py, which makes the posters.
 */
export type Layout = 'wide' | 'tall';
/** Place in fractions of the picture, radius in fractions of its width, place along the arm, group, and how the ellipse lies. */
export type Lamp = { x: number; y: number; r: number; s: number; group: number; flat: number; turn: number };
export type ArmLight = { /** Draws the arm; one number per lamp, 0 to 1.2. */ draw(values: Float32Array): void; /** Fewer pixels, for a chip that cannot keep up. */ ease(): boolean; dispose(): void };

export const shapeOf = (layout: Layout) => arm[layout].shape;
export const lampsOf = (layout: Layout): Lamp[] => (arm[layout].lamps as number[][]).map(([x, y, r, s, group, flat, turn]) => ({ x, y, r, s, group, flat, turn }));

const groups = 12;
// Corner is where a point lies on the picture, from the top left. Group -1 is the whole picture.
const vertex = `attribute vec2 corner; attribute vec4 lamp; attribute vec3 kind; attribute float value;
uniform vec3 weight[4]; uniform float shape; varying vec2 at, part; varying float edge; varying vec3 w0, w1, w2, w3;
float own(float g, float k, float w) { return abs(g - k) < .5 ? value : w; }
vec3 mine(vec3 w, float first) { return vec3(own(kind.x, first, w.r), own(kind.x, first + 1., w.g), own(kind.x, first + 2., w.b)); }
void main() {
  at = corner; part = vec2(0.); edge = 0.;
  if (kind.x > -.5) { vec2 way = corner - lamp.xy; float c = cos(lamp.w), s = sin(lamp.w); way.y *= shape; part = vec2((way.x * c + way.y * s) / kind.y, way.y * c - way.x * s) / lamp.z; edge = lamp.z; }
  w0 = mine(weight[0], 0.); w1 = mine(weight[1], 3.); w2 = mine(weight[2], 6.); w3 = mine(weight[3], 9.);
  gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
}`;
const fragment = `precision highp float;
uniform sampler2D off, l0, l1, l2, l3; uniform float width; varying vec2 at, part; varying float edge; varying vec3 w0, w1, w2, w3;
void main() {
  float cover = 1.; vec3 tint = vec3(1., .13, 0.); // the glow on skin and floor: pure #ff5210 would look pink on white
  if (edge > 0.) { cover = clamp((.835 - length(part)) * edge * width + .5, 0., 1.); if (cover <= 0.) discard; tint = vec3(1., .0844, .0052); }
  vec3 a = texture2D(l0, at).rgb, b = texture2D(l1, at).rgb, c = texture2D(l2, at).rgb, d = texture2D(l3, at).rgb, o = texture2D(off, at).rgb;
  float light = dot(a * a, w0) + dot(b * b, w1) + dot(c * c, w2) + dot(d * d, w3);
  vec3 sum = mix(o / 12.92, pow((o + .055) / 1.055, vec3(2.4)), step(.04045, o)) + tint * light / .35;
  float low = min(sum.r, min(sum.g, sum.b)); sum -= low < .08 ? low - 6.25 * low * low : .04;
  float high = max(sum.r, max(sum.g, sum.b)); if (high > .76) sum *= (1. - .0576 / (high - .52)) / high; // highlights keep their hue
  sum = clamp(sum, 0., 1.); sum = mix(sum * 12.92, 1.055 * pow(sum, vec3(1. / 2.4)) - .055, step(.0031308, sum));
  // A trace of grain hides the steps in the dark room.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  gl_FragColor = vec4(sum + grain / 90., cover);
}`;

/** Decoded beside the page, so that a large picture never holds up the scroll. */
const load = async (src: string) => createImageBitmap(await (await fetch(src)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const pause = () => new Promise((go) => { setTimeout(go, 16); });

export async function createArmLight(canvas: HTMLCanvasElement, layout: Layout): Promise<ArmLight> {
  const lamps = lampsOf(layout), shape = shapeOf(layout), wide = layout === 'wide', dense = Math.min(devicePixelRatio, wide ? 1.5 : 2), large = canvas.clientWidth * dense > 1300;
  const sizes = wide ? [large ? 2400 : 1200, large ? 1920 : 960] : [1080, 1080];
  const pictures = await Promise.all([`off-${sizes[0]}`, ...[0, 1, 2, 3].map((i) => `lamps${i}-${sizes[1]}`)].map((name) => load(`/visuals/arm/${layout}-${name}.webp`)));
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL not available');
  const dispose = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  await pause();
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { const why = gl.getProgramInfoLog(program); dispose(); throw new Error(why || 'Shader'); }
  gl.useProgram(program);
  for (const [i, picture] of pictures.entries()) {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture); picture.close();
    for (const [k, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, value);
    gl.uniform1i(gl.getUniformLocation(program, ['off', 'l0', 'l1', 'l2', 'l3'][i]), i);
    await pause();
  }

  // The picture first, then two triangles for every lamp; blending softens the rim of a lamp over one pixel.
  const corners = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]], points = (lamps.length + 1) * 6;
  const fixed = new Float32Array([
    ...corners.flatMap(([x, y]) => [x / 2 + .5, y / 2 + .5, 0, 0, 0, 0, -1, 1, 0]),
    ...lamps.flatMap(({ x, y, r, group, flat, turn }) => corners.flatMap(([a, b]) => [x + a * r * .9, y + b * r * .9 / shape, x, y, r, turn, group, flat, 0])),
  ]);
  const give = (name: string, size: number, stride: number, offset: number) => { const at = gl.getAttribLocation(program, name); if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4); };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, fixed, gl.STATIC_DRAW); give('corner', 2, 9, 0); give('lamp', 4, 9, 2); give('kind', 3, 9, 6);
  const own = new Float32Array(points), sum = new Float32Array(groups), count = new Float32Array(groups); for (const l of lamps) count[l.group]++;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, own, gl.DYNAMIC_DRAW); give('value', 1, 1, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const uWeight = gl.getUniformLocation(program, 'weight'), uWidth = gl.getUniformLocation(program, 'width'); gl.uniform1f(gl.getUniformLocation(program, 'shape'), shape);
  let ratio = dense, wideNow = 0, highNow = 0;
  const measure = () => { wideNow = canvas.clientWidth; highNow = canvas.clientHeight; }, size = new ResizeObserver(measure); size.observe(canvas); measure();
  return {
    draw(values) {
      const w = Math.round(wideNow * ratio), h = Math.round(highNow * ratio);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform1f(uWidth, w); }
      sum.fill(0);
      lamps.forEach(({ group }, i) => { sum[group] += values[i] / count[group]; own.fill(values[i], (i + 1) * 6, (i + 2) * 6); });
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, own); gl.uniform3fv(uWeight, sum); gl.drawArrays(gl.TRIANGLES, 0, points);
    },
    ease() { if (ratio <= .75) return false; ratio *= .75; return true; },
    dispose() { size.disconnect(); dispose(); },
  };
}
