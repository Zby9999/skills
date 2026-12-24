/**
 * Draws a pre-rendered scene frame (ImageBitmap or HTMLVideoElement) covering a
 * canvas and re-injects live 24 fps film grain matching the pre-tone-mapped
 * ACES Filmic look, plus 4x4 linear-light supersampling whenever downscaled.
 *
 * Falls back to a high-quality 2D canvas blit when WebGL is unavailable.
 */

export type BakedSource = ImageBitmap | HTMLVideoElement;

export interface BakedPicture {
  /** Draw `src` (whose natural dimensions are `w` x `h`) covering the canvas at `time` (seconds). */
  draw(
    src: BakedSource,
    w: number,
    h: number,
    time: number,
    options: { grain: number; exposure: number; fresh: boolean },
  ): void;
  dispose(): void;
}

// Three.js ACES Filmic matrices (column-major)
const ACES_IN = [0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777];
const ACES_OUT = [1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602];

function invert3(m: number[]) {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    A, -(b * i - c * h), b * f - c * e,
    B, a * i - c * g, -(a * f - c * d),
    C, -(a * h - b * g), a * e - b * d,
  ].map((x) => x / det);
}

// Calibrated near-black floor so pixels crushed to 0 during encoding still receive subtle grain speckle.
const BLACK_FLOOR = "0.0004";

const VERT = `attribute vec2 aPos; varying vec2 vUv;
  void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

const FRAG = `precision highp float;
  uniform sampler2D tPic; uniform vec4 uCrop; uniform vec2 uRes;
  uniform float uTime, uGrain, uExp, uFoot;
  uniform mat3 uIn, uOut, uInvIn, uInvOut;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 decode(vec3 c){ return mix(pow((c + .055) / 1.055, vec3(2.4)), c / 12.92, step(c, vec3(.04045))); }
  vec3 encode(vec3 c){ return mix(pow(c, vec3(.41666)) * 1.055 - .055, c * 12.92, step(c, vec3(.0031308))); }
  vec3 fit(vec3 v){ return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); }
  vec3 unfit(vec3 y){
    y = clamp(y, 0., 1.012);
    vec3 a = 1. - .983729 * y, b = .0245786 - .432951 * y, c = -.000090537 - .238081 * y;
    return (-b + sqrt(b * b - 4. * a * c)) / (2. * a);
  }
  void main(){
    vec2 uv = uCrop.xy + vec2(vUv.x, 1. - vUv.y) * uCrop.zw;
    vec3 s = texture2D(tPic, uv).rgb;
    // 4x4 linear-light supersampling prevents horizontal stripe moire when downscaling 1px ASCII edges.
    if (uFoot > 1.01) {
      vec2 d = uCrop.zw / uRes * .25;
      vec3 sum = vec3(0.);
      for (int i = 0; i < 4; i++)
        for (int j = 0; j < 4; j++)
          sum += decode(texture2D(tPic, uv + (vec2(i, j) - 1.5) * d).rgb);
      s = encode(sum / 16.);
    }
    float k = uExp / .6;
    vec3 col = max(max(s.r, s.g), s.b) < .5 / 255. ? vec3(${BLACK_FLOOR}) : uInvIn * unfit(uInvOut * decode(s)) / k;
    col += (hash(vUv * uRes + uTime) - .5) * uGrain;
    col = max(col, 0.);
    gl_FragColor = vec4(encode(clamp(uOut * fit(uIn * (col * k)), 0., 1.)), 1.);
  }`;

export function createBakedPicture(canvas: HTMLCanvasElement): BakedPicture {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
  });
  if (!gl) return create2d(canvas);

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };

  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const loc = (n: string) => gl.getUniformLocation(prog, n);
  const uCrop = loc("uCrop");
  const uRes = loc("uRes");
  const uTime = loc("uTime");
  const uGrain = loc("uGrain");
  const uExp = loc("uExp");
  const uFoot = loc("uFoot");

  gl.uniformMatrix3fv(loc("uIn"), false, ACES_IN);
  gl.uniformMatrix3fv(loc("uOut"), false, ACES_OUT);
  gl.uniformMatrix3fv(loc("uInvIn"), false, invert3(ACES_IN));
  gl.uniformMatrix3fv(loc("uInvOut"), false, invert3(ACES_OUT));

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  let uploaded: BakedSource | null = null;

  return {
    draw(src, w, h, time, { grain, exposure, fresh }) {
      const cw = gl.drawingBufferWidth;
      const ch = gl.drawingBufferHeight;
      if (fresh || src !== uploaded) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
        uploaded = src;
      }
      const scale = Math.max(cw / w, ch / h);
      const sw = cw / scale / w;
      const sh = ch / scale / h;
      gl.viewport(0, 0, cw, ch);
      gl.uniform4f(uCrop, (1 - sw) / 2, (1 - sh) / 2, sw, sh);
      gl.uniform2f(uRes, cw, ch);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uGrain, grain);
      gl.uniform1f(uExp, exposure);
      gl.uniform1f(uFoot, 1 / scale);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      // Defer context loss one tick so React StrictMode dev remounts survive while real unmounts free GPU contexts.
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
      });
    },
  };
}

function create2d(canvas: HTMLCanvasElement): BakedPicture {
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  return {
    draw(src, w, h) {
      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.max(cw / w, ch / h);
      const sw = cw / scale;
      const sh = ch / scale;
      ctx.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cw, ch);
    },
    dispose() {},
  };
}
