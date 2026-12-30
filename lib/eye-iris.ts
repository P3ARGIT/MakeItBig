import { iris, lens } from './dive';

/**
 * The iris of the main eye up close: a folded landscape instead of a flat picture. The relief is worked out once, into two
 * small pictures made ahead of time, so that a frame only has to look it up. The pupil is an opening: behind it lies the
 * passage of lib/tunnel.ts.
 */
export type Relief = {
  /** Does one small step of the preparation, or with `rush` all of it. True once everything is there. */ prepare(rush: boolean): boolean;
  draw(view: ReliefView): void;
};
export type ReliefView = {
  w: number; h: number; /** The middle of the iris on the screen. */ mid: number[]; /** Distance from the camera to the iris. */ far: number; /** Radius of the pupil. */ pupil: number;
  /** All from 0 to 1: how far the landscape has replaced the flat iris and the drawn white the photographed one, the height of the folds, and how far the pupil is open. */
  show: number; white: number; rise: number; open: number;
  /** The round lamp: its place and radius on the iris, and its strength. */ lamp: number[];
  /** Steps along the relief. */ steps: number;
};
/** Width of the picture of the iris, and how much of it the iris fills. The heights need no more than half of that. */
const size = 2048, fill = .96, strips = 8;

const shared = `const float IR = ${iris.r.toFixed(3)}, FILL = ${fill.toFixed(3)}, HIGH = .14, BED = .055, LENS = ${lens.toFixed(3)};\n`;
/** Draws the iris as a flat disc: slopes and colour in one picture, height in the other. It uses the threads of paint(), so the landscape has the pattern of the eye on the wall. */
const bake = (paint: string) => `precision highp float; uniform vec2 at; uniform float part; ${shared}${paint}
float relief(vec2 v) {
  float t = clamp(length(v) * 2. - 1., -.05, 1.1), turn = atan(-v.x, v.y) / 6.2831853 + .5, bend = turn + ((noise(vec2(turn * 23., t * 2.4), 23., 1.) - .5) * .016 + (noise(vec2(turn * 71., t * 5.), 71., 6.) - .5) * .004) * .85;
  float broad = noise(vec2(bend * 47., t * 1.1), 47., 4.), a = noise(vec2(bend * 118., t * 1.9), 118., 8.), b = noise(vec2(bend * 263., t * 2.7), 263., 12.);
  float ruff = .29 + .13 * (noise(vec2(turn * 19., .5), 19., 24.) - .5) + .09 * (a - .5), fold = (t - ruff) / .085, foot = 1. - t / .09;
  float pit = smoothstep(.6, .78, noise(vec2(bend * 61., t * 1.6 + .4), 61., 20.)) * smoothstep(ruff - .06, ruff + .05, t) * smoothstep(.82, .5, t);
  return .03 * smoothstep(0., .34, t) * (1. - .75 * smoothstep(.34, 1., t)) + .016 * exp(-fold * fold) + .022 * broad * smoothstep(0., .1, t) + .009 * pow(1. - abs(2. * a - 1.), 1.6) + .0045 * pow(1. - abs(2. * b - 1.), 1.6)
    - .022 * pit - .004 * smoothstep(.2, 1., sin(t * 34. + broad * 4.)) * smoothstep(.45, .7, t) - .05 * smoothstep(.93, 1.02, t) - .03 * pow(max(0., foot), 2.);
}
void main() {
  vec2 v = (gl_FragCoord.xy * at - .5) * 2. / FILL; float r = length(v); if (r < .4 || r > 1.06) { gl_FragColor = vec4(.5, .5, 0., 0.); return; }
  float high = relief(v); if (part > .5) { gl_FragColor = vec4(clamp((high + BED) / HIGH, 0., 1.)); return; }
  const float e = .0022; vec2 slope = normalize(vec3(high - relief(v + vec2(e, 0.)), high - relief(v + vec2(0., e)), e * IR)).xy;
  vec3 c = paint(atan(-v.x, v.y) / 6.2831853 + .5, clamp(r * 2. - 1., 0., 1.), .0004, .85, vec3(1., 0., 0.), vec3(0., 1., 0.), 1.);
  gl_FragColor = vec4(slope * .5 + .5, sqrt(clamp(c.rg * .5, 0., 1.)));
}`;

const surface = (noise: string) => `precision highp float; ${shared}
uniform sampler2D skin, heights; uniform vec2 screen, mid; uniform vec3 far, near; uniform vec4 lamp;
uniform float away, pupil, show, white, rise, open, steps;
${noise}
// Bright light bends towards white instead of being cut off.
vec3 tone(vec3 x) { return pow(max(x, 0.) * (1. + x * .12) / (1. + x * .32), vec3(1. / 2.2)); }
vec2 onDisc(vec2 q) { float r = length(q); return q / r * (.5 + .5 * clamp((r - pupil) / (IR - pupil), -.1, 1.1)) * .5 * FILL + .5; }
float high(vec2 q) { return texture2D(heights, onDisc(q)).r * HIGH - BED; }

vec3 landscape(vec2 q, vec2 slant, float px) {
  // From the highest crest down, until the line of sight meets a fold; the last step is divided where the two cross.
  float step1 = HIGH / steps, h = HIGH - BED, was = 0., gap = 0.;
  for (int i = 0; i < 8; i++) { if (float(i) >= steps) break; h -= step1; gap = high(q - slant * h * rise) - h; if (gap >= 0.) break; was = gap; }
  h += step1 * clamp(gap / max(gap - was, 1e-4), 0., 1.); q -= slant * h * rise;
  float r = length(q), t = clamp((r - pupil) / (IR - pupil), 0., 1.); vec4 s = texture2D(skin, onDisc(q)); vec2 tilt = (s.xy * 2. - 1.) * rise; vec2 fn = s.zw * s.zw * 2.;
  // Close by, finer threads appear between the baked ones.
  float detail = smoothstep(.0012, .0005, px);
  if (detail > 0.) { float turn = atan(-q.x, q.y) / 6.2831853 + .5, k = noise(vec2(turn * 811. + t * 3., t * 7.), 811., 3.), m = noise(vec2(turn * 1709. - t * 5., t * 11.), 1709., 9.); fn *= 1. + detail * ((k - .5) * .5 + (m - .5) * .4); tilt += vec2(-q.y, q.x) / r * detail * ((k - .5) * .3 + (m - .5) * .3); }
  vec3 n = normalize(vec3(tilt, sqrt(max(.04, 1. - dot(tilt, tilt))))), L = normalize(vec3(-.62, .66, .52)); vec2 way = normalize(L.xy);
  // Raking light from the upper left: folds throw their shadow, and so does the rim of the eye.
  float mine = high(q), sun = 1.;
  for (int i = 1; i < 5; i++) { if (float(i) * 2. > steps) break; float k = float(i) * float(i) * .0045 + .004; sun = min(sun, 1. - smoothstep(0., .014, high(q + way * k) - mine - k * .32)); }
  float rim = smoothstep(-.01, .13, IR - length(q + way * .075));
  vec3 c = (far * fn.x + near * fn.y) * mix(vec3(1.), vec3(.44, .36, .32) + vec3(1.6, 1.2, 1.) * max(0., dot(n, L)) * sun, rise) * mix(1., mix(.26, 1.1, rim), rise);
  c *= mix(1., mix(.55, 1.1, smoothstep(-.02, .06, mine)), rise);
  return c + vec3(1., .7, .45) * pow(max(0., dot(n, normalize(L + vec3(0., 0., 1.)))), 40.) * .1 * sun * rim * rise;
}

void main() {
  float one = 2. / screen.y, px = one * LENS * away; vec2 q = ((gl_FragCoord.xy - screen * .5) * one - mid) * LENS * away; float r = length(q), over = smoothstep(pupil - px, pupil + px, r), alpha = 1.;
  vec3 c = vec3(0.), night = vec3(.043, .043, .047);
  if (over > 0.) {
    if (r < IR * 1.03) c = landscape(q, q / away, px);
    // The white, in the light of the render: the photo gets too coarse this close.
    vec3 ball = vec3(.80, .755, .70) * (1. - .3 * smoothstep(-.3, 1.1, dot(q, vec2(.55, -.75)))) * mix(.42, 1., smoothstep(IR, IR + .09, r));
    c = tone(mix(c, mix(vec3(.10, .035, .02), ball, smoothstep(IR, IR + .03, r)), smoothstep(IR - .008, IR + .008, r)));
    alpha = show * mix(smoothstep(IR + .012, IR - .006, r), 1., white);
  }
  // Through the pupil the passage shows, in the shadow of the edge of the iris.
  float a = mix(1., .8 * pow(1. - clamp((1. - r / pupil) / .2, 0., 1.), 1.4) * smoothstep(0., .7, away), open);
  c = mix(night * mix(a, 0., open), c, over); a = mix(a, 1., over);
  if (away > .1) {
    // The cornea: a lamp that lies over everything, and a thin sheen along the upper left.
    vec2 e = q / IR; float glass = clamp((away - .12) / .5, 0., 1.) * show, soft = px / IR;
    c += vec3(1., .97, .93) * .15 * smoothstep(.06, 0., abs(length(e) - .87)) * smoothstep(.45, .95, dot(normalize(e), vec2(-.66, .75))) * glass;
    float light = lamp.w * smoothstep(lamp.z + soft, lamp.z * .9 - soft, length(e - lamp.xy)); c = mix(c, vec3(1., .992, .98), light); a = mix(a, 1., light);
  }
  float dust = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  gl_FragColor = vec4(clamp(c + dust * .012 * a, 0., a), a) * alpha;
}`;

export function createRelief(gl: WebGLRenderingContext, vertex: string, glsl: { noise: string; paint: string }, colours: { far: ArrayLike<number>; near: ArrayLike<number> }): Relief {
  type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
  const make = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s; };
  const link = (fragment: string): Program => {
    const program = gl.createProgram()!, places = new Map<string, WebGLUniformLocation | null>();
    gl.attachShader(program, make(gl.VERTEX_SHADER, vertex)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, fragment)); gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    return { program, at: (name) => { if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name)); return places.get(name)!; } };
  };
  // Asking for the result would wait for the compiler, so where the browser can tell, the first question is whether it is ready.
  const later = gl.getExtension('KHR_parallel_shader_compile'), busy = ({ program }: Program) => !!later && !gl.getProgramParameter(program, later.COMPLETION_STATUS_KHR);
  let baker: Program | undefined, scene: Program | undefined, done = 0, target: WebGLFramebuffer | null = null; const pictures: WebGLTexture[] = [];
  const picture = (unit: number, wide: number) => {
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wide, wide, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic'); if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  /** One strip of a picture; the last one of each also makes its small versions. */
  const strip = (k: number) => {
    const heights = k === strips, wide = heights ? size / 2 : size, unit = heights ? 4 : 3; target ??= gl.createFramebuffer();
    if (!k || heights) pictures.push(picture(unit, wide));
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pictures[heights ? 1 : 0], 0);
    gl.useProgram(baker!.program); gl.uniform2f(baker!.at('at'), 1 / wide, 1 / wide); gl.uniform1f(baker!.at('part'), heights ? 1 : 0); gl.viewport(0, 0, wide, wide);
    if (!heights) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, k * size / strips, size, size / strips); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    if (k >= strips - 1) { gl.activeTexture(gl.TEXTURE0 + unit); gl.generateMipmap(gl.TEXTURE_2D); }
  };
  return {
    prepare(rush) {
      if (done > strips) return true;
      if (!baker) { baker = link(bake(glsl.noise + glsl.paint)); scene = link(surface(glsl.noise)); if (!rush) return false; }
      if (!rush && (busy(baker) || busy(scene!))) return false;
      if (!done) {
        const { program, at } = scene!; if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) || 'Shader');
        gl.useProgram(program); gl.uniform1i(at('skin'), 3); gl.uniform1i(at('heights'), 4); gl.uniform3f(at('far'), colours.far[0], colours.far[1], colours.far[2]); gl.uniform3f(at('near'), colours.near[0], colours.near[1], colours.near[2]);
      }
      do strip(done++); while (rush && done <= strips);
      if (done <= strips) return false;
      // Many drivers finish a shader when it is first used, so one hidden pixel is drawn before the wall.
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.useProgram(scene!.program); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
      return true;
    },
    draw(v) {
      const { program, at } = scene!; gl.useProgram(program);
      gl.uniform2f(at('screen'), v.w, v.h); gl.uniform2f(at('mid'), v.mid[0], v.mid[1]); gl.uniform1f(at('away'), v.far); gl.uniform4f(at('lamp'), v.lamp[0], v.lamp[1], v.lamp[2], v.lamp[3]);
      for (const k of ['pupil', 'show', 'white', 'rise', 'open', 'steps'] as const) gl.uniform1f(at(k), v[k]);
      // As long as the wall is still there, only the square around the iris counts.
      const reach = v.h / 2 / v.far * 1.05; if (!v.white) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(v.w / 2 + v.mid[0] * v.h / 2 - reach), Math.floor(v.h / 2 + v.mid[1] * v.h / 2 - reach), Math.ceil(reach * 2), Math.ceil(reach * 2)); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
    },
  };
}
