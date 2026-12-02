// Fire along the bottom of the window, after Fahrenheit 451.
// The flames are a fluid: one small float texture keeps velocity, pressure and
// heat between frames, and runs 18 times a frame: advection and forces (buoyancy,
// curl-noise turbulence, vorticity, the pointer's wind), sixteen Jacobi
// iterations of the pressure, then the projection that keeps the flow
// divergence-free. A second texture carries the smoke on that flow. The picture
// reads the heat at full sharpness through domain-warped noise for the fine
// tongues, maps it to a palette (black-body light by default), in high dynamic
// range with a filmic tone map, over a back layer of slower, taller, out-of-focus
// fire, with rising embers, heat haze and a bloom. The context gauge is a heat
// halo behind the fire, a burn front along the bottom edge and a reading in
// degrees Fahrenheit, 451 being the thread's relaunch threshold.
import {
  normalize, abs, box, buffer, cos, fwidth, picture, clamp, dot, dt, exp, first, floor, fract, int, length, max, min, mix, mod, pointers, pow, scene,
  shader, shapes, sin, size, smoothstep, sqrt, step, table, time, turn, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Box, Buffer, int as Int, vec2 as V2, vec3 as V3, vec4 as V4 } from 'claude-code/shader'

const v = values({
  flags: [0, 127],   // +1 embers, +2 pointer, +4 context gauge, +8 cold cache, +16 light forced, +32 heat haze, +64 dark forced
  fill: [0, 1.2],    // context vs relaunch threshold (1 = 451 °F)
  // The app rounds each value to 10 bits of its range: packed values stay small
  flame: [0, 39],    // palette (0 pyre, 1 salamander, 2 phoenix, 3 gas, 4 chemical) + 5 x muted + 10 x engine
  scale: [0, 11],    // height (0 low, 1 medium, 2 high, 3 towering) + 4 x pace (0 slow, 1 normal, 2 fast)
  drop: [0, 1],      // 1 while /desktop-fourfiveone drop shows a page dropped at the window's middle
  shine: [0, 8],     // glow (0 soft, 1 normal, 2 strong) + 3 x brightness (0 dim, 1 normal, 2 bright)
  // Claude at work: 0 idle, 1 thinking or calling tools, 0.55 writing, 2 for a
  // moment at each tool call. The app eases values, so this one stays alone and
  // means something at every step between two states.
  mind: [0, 2],
  kilo: [0, 1023],   // the context in thousands of tokens (the °F reading), exact at 10 bits
})

const NX = 224       // the simulation grid, across
const NY = 112       //   and up
const SIMH = 0.62    // the share of the window's height it covers, from the bottom
const JACOBI = 16

const flag = (k: number) => mod(floor(floor(v.flags + 0.5) / k), 2)
const heightK = () => {
  const i = mod(floor(v.scale + 0.5), 4)
  return i < 0.5 ? 0.55 : i < 1.5 ? 0.85 : i < 2.5 ? 1.15 : 1.5
}
const speedK = () => 0.7 + 0.3 * floor(floor(v.scale + 0.5) / 4)
const glowK = () => 0.6 + 0.4 * mod(floor(v.shine + 0.5), 3)
const exposureK = () => {
  const b = floor(floor(v.shine + 0.5) / 3)
  return b < 0.5 ? 0.65 : b < 1.5 ? 0.9 : 1.2
}
// engine: 0 tongues (A), 1 particles (B), 2 volume (D), 3 tongues + particles
const look = () => floor(v.flame + 0.5)
const code = () => mod(look(), 10)
const muted = () => (code() > 4.5 ? 1 : 0)
const pal = () => (code() > 4.5 ? code() - 5 : code())

function hash(n: Int): Int {
  let x = int(n)
  x = int(x ^ (x >>> 16))
  x = int(x * 73244475)
  x = int(x ^ (x >>> 16))
  x = int(x * 73244475)
  x = int(x ^ (x >>> 16))
  return x
}
function h3(x: number, y: number, z: number): number {
  return unsigned(hash(int(int(x) * 73856093 ^ int(y) * 19349663 ^ int(z) * 83492791))) / 4294967296
}

// Value noise in 3D (the third axis is time: no tiling, no loop)
function noise3(x: number, y: number, z: number): number {
  const ix = floor(x)
  const iy = floor(y)
  const iz = floor(z)
  const fx = x - ix
  const fy = y - iy
  const fz = z - iz
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const uz = fz * fz * (3 - 2 * fz)
  const a = mix(mix(h3(ix, iy, iz), h3(ix + 1, iy, iz), ux), mix(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), ux), uy)
  const b = mix(mix(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), ux), mix(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), ux), uy)
  return mix(a, b, uz)
}
// Value noise in 2D: half the hashes, for what does not move
function noise2(x: number, y: number): number {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  return mix(mix(h3(ix, iy, 3), h3(ix + 1, iy, 3), ux), mix(h3(ix, iy + 1, 3), h3(ix + 1, iy + 1, 3), ux), uy)
}
function fbm3(x: number, y: number, z: number): number {
  let f = 0
  let amp = 0.5
  let fr = 1
  for (const o of [0, 1, 2]) {
    f = f + amp * noise3(x * fr + o * 17.1, y * fr - o * 9.3, z * fr * 0.7 + o * 3.1)
    amp = amp * 0.5
    fr = fr * 2.07
  }
  return f / 0.875
}

// Black body at T kelvin, from Planck at three wavelengths, brightest channel 1
function blackbody(t: number): V3 {
  const tk = max(t, 700)
  const br = 1 / (0.0846 * (exp(14388 / (0.61 * tk)) - 1))
  const bg = 1 / (0.0503 * (exp(14388 / (0.55 * tk)) - 1))
  const bb = 1 / (0.0217 * (exp(14388 / (0.465 * tk)) - 1))
  const m = max(max(br, bg), max(bb, 0.0000001))
  return vec3(br / m, bg / m, bb / m)
}

// The flame's color at heat t (0 to ~1.4) and screen x, by palette
function flameColor(t: number, x: number): V3 {
  const d = pal()
  const pyre = vec3(blackbody(850 + 2100 * t) * vec3(1.0, 0.93, 0.86))
  const sal = vec3(blackbody(780 + 1350 * t) * vec3(1.0, 0.72, 0.6))
  const pho = vec3(blackbody(1150 + 4400 * t))
  const gas = vec3(mix(mix(vec3(0.22, 0.08, 0.85), vec3(0.15, 0.5, 1.0), smoothstep(0.15, 0.6, t)), vec3(0.78, 0.93, 1.0), smoothstep(0.75, 1.25, t)))
  // metal salts: copper green, potassium violet, strontium crimson, drifting along the fire
  const z1 = 0.5 + 0.5 * sin(x * 7.3 + time * 0.11)
  const z2 = 0.5 + 0.5 * sin(x * 4.1 - time * 0.07 + 2)
  const salts = vec3(mix(mix(vec3(0.2, 1.0, 0.35), vec3(0.62, 0.28, 1.0), z1), vec3(1.0, 0.1, 0.22), z2 * 0.7))
  const chem = vec3(mix(salts * salts * 1.15, vec3(1.0, 0.98, 0.9), smoothstep(1.1, 1.7, t) * 0.6))
  return vec3(pyre * max(1 - abs(d), 0) + sal * max(1 - abs(d - 1), 0) + pho * max(1 - abs(d - 2), 0) + gas * max(1 - abs(d - 3), 0) + chem * max(1 - abs(d - 4), 0))
}
// How much light a palette gives (the blue gas flame and the salts are fainter)
function power(): number {
  const d = pal()
  return max(1 - abs(d), 0) + 1.05 * max(1 - abs(d - 1), 0) + 0.9 * max(1 - abs(d - 2), 0) + 1.5 * max(1 - abs(d - 3), 0) + 0.75 * max(1 - abs(d - 4), 0)
}

// Bilinear read of a nearest-filtered float buffer (a 32-bit float texture is not
// filterable on every GPU: never count on its linear filter). q in cells.
function flowAt(q: V2): V4 {
  const qc = vec2(clamp(q, vec2(0, 0), vec2(NX - 1.001, NY - 1.001)))
  const i = vec2(floor(qc))
  const f = vec2(qc - i)
  const a = vec4(flow.at(i))
  const b = vec4(flow.at(vec2(i + vec2(1, 0))))
  const c = vec4(flow.at(vec2(i + vec2(0, 1))))
  const e = vec4(flow.at(vec2(i + vec2(1, 1))))
  return vec4(mix(mix(a, b, f.x), mix(c, e, f.x), f.y))
}

// The fuel along the bottom: a broken, breathing line of burning paper
function fuel(x: number, t: number): number {
  const n = fbm3(x * 0.11, t * 0.9, 1.7)
  const gaps = smoothstep(0.25, 0.55, noise3(x * 0.03, t * 0.08, 5.2) + 0.12)
  return clamp((0.15 + 1.5 * n * n) * gaps, 0, 1.3)
}

// The fluid: xy velocity (cells a second), z pressure, w heat
const flow: Buffer = buffer({ size: [NX, NY], float: 32, filter: 'nearest', repeat: 2 + JACOBI }, p => {
  const c = vec2(p.cell)
  const me = vec4(flow.at(c))
  const L = vec4(flow.at(vec2(c - vec2(1, 0))))
  const R = vec4(flow.at(vec2(c + vec2(1, 0))))
  const D = vec4(flow.at(vec2(c - vec2(0, 1))))
  const U = vec4(flow.at(vec2(c + vec2(0, 1))))
  let out = me
  if (turn < 0.5) {
    const sp = speedK()
    const h = dt > 0 ? min(dt, 0.05) * sp : 0.033 * sp
    const cold = flag(8)
    // advection: semi-Lagrangian, back along the velocity
    const a = vec4(flowAt(vec2(c - vec2(me.x, me.y) * h)))
    let vel = vec2(mix(vec2(a.x, a.y), vec2(L.x + R.x + D.x + U.x, L.y + R.y + D.y + U.y) * 0.25, 0.12))
    let heat = a.w
    // vorticity confinement: the curl's own gradient pushes eddies back up
    const cur = (R.y - L.y - U.x + D.x) * 0.5
    const cL = abs(vec4(flow.at(vec2(c - vec2(2, 0)))).y - me.y - vec4(flow.at(vec2(c + vec2(-1, 1)))).x + vec4(flow.at(vec2(c + vec2(-1, -1)))).x)
    const cR = abs(me.y - vec4(flow.at(vec2(c + vec2(2, 0)))).y - vec4(flow.at(vec2(c + vec2(1, 1)))).x + vec4(flow.at(vec2(c + vec2(1, -1)))).x)
    const cD = abs(vec4(flow.at(vec2(c + vec2(1, -1)))).y - vec4(flow.at(vec2(c + vec2(-1, -1)))).y - me.x + vec4(flow.at(vec2(c - vec2(0, 2)))).x)
    const cU = abs(vec4(flow.at(vec2(c + vec2(1, 1)))).y - vec4(flow.at(vec2(c + vec2(-1, 1)))).y - vec4(flow.at(vec2(c + vec2(0, 2)))).x + me.x)
    const gN = vec2(cR - cL, cU - cD)
    const gl = max(length(gN), 0.0001)
    vel = vec2(vel + vec2(gN.y, -gN.x) * (cur / gl) * (2.2 * h) * smoothstep(0.02, 0.2, heat))
    // buoyancy, and a curl-noise breeze where it is hot
    vel = vec2(vel + vec2(0, 1) * (heat * 165 * h))
    const nx = c.x * 0.075
    const ny = c.y * 0.075 - time * 0.9 * sp
    const nz = time * 0.33 * sp
    const e = 0.6
    const dnx = noise3(nx + e, ny, nz) - noise3(nx - e, ny, nz)
    const dny = noise3(nx, ny + e, nz) - noise3(nx, ny - e, nz)
    vel = vec2(vel + vec2(dny, -dnx) * (170 * h * min(heat * 2, 1)))
    // the pointer: its wind drags the air and fans the flames it crosses; a press
    // drops a page, which falls into the fire (a gust), lands and flares up
    for (const ptr of pointers) {
      const live = (1 - clamp(ptr.gone, 0, 1)) * flag(2)
      const pc = vec2(ptr.where.x * NX, (ptr.where.y / SIMH) * NY)
      const pv = vec2(vec2(ptr.where.x - ptr.where.z, (ptr.where.y - ptr.where.w) / SIMH) * vec2(NX, NY))
      const dd = vec2(c - pc)
      const fall = exp(-dot(dd, dd) / 700)
      vel = vec2(vel + clamp(pv, vec2(-10, -10), vec2(10, 10)) * (fall * live * 16))
      // fanning: fresh air feeds the flames along the stroke, in the lower half
      const fan = fall * min(length(pv), 6) / 6 * smoothstep(NY * 0.55, NY * 0.1, c.y)
      heat = heat + fan * live * 0.35
      const pressed = ptr.down > 0.5 ? 1 : 0
      const gust = ptr.age < 0.3 ? 1 : 0
      const landed = ptr.age > 0.45 && ptr.age < 1.0 ? 1 - smoothstep(0.45, 1.0, ptr.age) : 0
      const db = vec2(c - vec2(pc.x, 7))
      const spot = exp(-(db.x * db.x) / 140 - (db.y * db.y) / 40) * pressed * flag(2)
      heat = heat + spot * (gust * 0.4 + landed * 1.6)
      vel = vec2(vel + vec2(0, 1) * (spot * (gust * 40 + landed * 100)))
    }
    // the fuel bed: the bottom rows burn
    heat = mix(heat, (L.w + R.w + D.w + U.w) * 0.25, 0.22)
    const bed = smoothstep(4, 0, c.y)
    const f = fuel(c.x, time * sp) * mix(1, 0.32, cold)
    heat = max(heat, f * bed)
    vel = vec2(vel.x, mix(vel.y, 26 + 30 * f, bed * 0.35))
    // cooling sets the height; cold cache cools faster (a fire banked to embers)
    const cool = (1 / max(heightK(), 0.3)) * mix(1, 2.6, cold) * (0.6 + 0.8 * noise3(c.x * 0.11, c.y * 0.11 - time * 0.7, time * 0.5))
    heat = max(heat * exp(-0.85 * cool * h) - 0.1 * cool * h, 0)
    heat = heat * smoothstep(NY - 1, NY - 10, c.y)
    vel = vec2(vel * exp(-mix(1.6, 0.4, min(heat * 3, 1)) * h))
    const sp2 = length(vel)
    vel = vec2(sp2 > 70 ? vel * (70 / sp2) : vel)
    out = first ? vec4(0) : vec4(vel.x, vel.y, me.z * 0.9, min(heat, 1.6))
  } else if (turn < 1.5 + JACOBI) {
    // Jacobi: pressure from the divergence
    const div = 0.5 * (R.x - L.x + U.y - D.y)
    out = vec4(me.x, me.y, (L.z + R.z + D.z + U.z - div) * 0.25, me.w)
  } else {
    // projection: the flow loses its divergence; the bottom edge is a wall
    let vel = vec2(vec2(me.x, me.y) - vec2(R.z - L.z, U.z - D.z) * 0.5)
    vel = vec2(c.y < 0.5 ? vec2(vel.x, max(vel.y, 0)) : vel)
    out = vec4(vel.x, vel.y, me.z, me.w)
  }
  return out
})

// Smoke, carried by the same flow: born where the flame cools, then fading
const soot: Buffer = buffer({ size: [NX, NY], float: 16, filter: 'nearest' }, p => {
  const c = vec2(p.cell)
  const me = vec4(flow.at(c))
  const h = dt > 0 ? min(dt, 0.05) * speedK() : 0.033
  const q = vec2(clamp(vec2(c - vec2(me.x, me.y) * h), vec2(0, 0), vec2(NX - 1.001, NY - 1.001)))
  const i = vec2(floor(q))
  const f = vec2(q - i)
  const s = mix(mix(soot.at(i).x, soot.at(vec2(i + vec2(1, 0))).x, f.x), mix(soot.at(vec2(i + vec2(0, 1))).x, soot.at(vec2(i + vec2(1, 1))).x, f.x), f.y)
  const sd = mix(s, (soot.at(vec2(c - vec2(1, 0))).x + soot.at(vec2(c + vec2(1, 0))).x + soot.at(vec2(c - vec2(0, 1))).x + soot.at(vec2(c + vec2(0, 1))).x) * 0.25, 0.3)
  const born = smoothstep(0.04, 0.2, me.w) * smoothstep(0.55, 0.2, me.w) * mix(0.35, 1.4, flag(8))
  const next = (sd + born * h * 1.2) * exp(-h * 0.45) * smoothstep(NY - 1, NY - 14, c.y)
  return vec4(first ? 0 : clamp(next, 0, 1), 0, 0, 1)
})

// The heat seen through fine, rising detail: the tongues of the flame
function heatAt(uv: V2, aspect: number, tt: number, lay: number): number {
  const su = vec2(uv.x, uv.y / SIMH)
  const fw = vec4(flowAt(vec2(su.x * NX - 0.5, su.y * NY - 0.5)))
  const q = vec2((uv.x + clamp(fw.x, -25, 25) * 0.0007) * aspect, uv.y)
  const n1 = fbm3(q.x * 7.5 + lay * 5.3, q.y * 2.2 - tt * 1.4, tt * 0.4)
  const n2 = fbm3(q.x * 11 + lay * 7 + n1 * 1.5, q.y * 7.5 - tt * 3.4, tt * 0.9)
  const env = fuel(uv.x * NX, tt)
  const H = 0.236 * pow(heightK() / 0.85, 1.8) * (0.12 + 2.6 * pow(n1, 2.2)) * (0.35 + 0.8 * env) * mix(1, 0.45, flag(8))
  const body = clamp(1 - uv.y / max(H, 0.001), 0, 1)
  const lick = smoothstep(0.55, 0.8, n2) * smoothstep(H * 1.9, H * 0.9, uv.y) * smoothstep(H * 0.5, H, uv.y) * 0.45
  return (pow(body, 1.5) * (0.35 + 1 * n2) + lick) * 0.82 * mix(1, 0.45, flag(8)) + fw.w * 0.4 * n2 * n2 * smoothstep(0.3, 0.8, fw.w)
}
// B: particles. 64 x 64 of them, each (x, y, age, generation), carried by the
// fluid, born along the fuel line, drawn as soft flame wisps added in HDR.
const PW = 64
const PH = 64
const eng = () => floor(look() / 10)
const useA = () => (eng() < 0.5 || eng() > 2.5 ? 1 : 0)
const useB = () => (eng() > 0.5 && eng() < 1.5 ? 1 : eng() > 2.5 ? 0.5 : 0)
const useD = () => (eng() > 1.5 && eng() < 2.5 ? 1 : 0)
function plife(idx: number, gen: number): number {
  return (0.7 + 0.9 * h3(idx, gen, 3)) * mix(0.75, 1.9, clamp((heightK() - 0.55) / 0.95, 0, 1)) * mix(1, 0.45, flag(8))
}
const parts: Buffer = buffer({ size: [PW, PH], float: 32, filter: 'nearest' }, p => {
  const id = vec2(p.cell)
  const pr = vec4(parts.at(id))
  const idx = id.y * PW + id.x
  const h = dt > 0 ? min(dt, 0.05) * speedK() * mix(1, 0.7, muted()) : 0.033
  const life = plife(idx, pr.w)
  const age = pr.z + h
  // reborn along the fuel line, or left waiting a frame
  const gen = pr.w + 1
  const x = h3(idx, gen, 1)
  const f = fuel(x * NX, time * speedK() * 0.35)
  const ok = step(h3(idx, gen, 2), clamp(0.25 + f * 0.4, 0, 1) * mix(1, 0.35, flag(8)))
  const born = vec4(x, 0.004 + 0.012 * h3(idx, gen, 5), ok > 0.5 ? 0 : 1000, gen)
  // carried by the flow, rising, swirled more as it ages
  const fw = vec4(flowAt(vec2(pr.x * NX - 0.5, (pr.y / SIMH) * NY - 0.5)))
  const aspect = size.x / max(size.y, 1)
  const a = age / max(life, 0.01)
  let vel = vec2(vec2(clamp(fw.x, -30, 30) / NX, (clamp(fw.y, -10, 70) * SIMH) / NY) * 0.5)
  vel = vec2(vel + vec2(0, 1) * ((0.13 + 0.09 * h3(idx, pr.w, 7)) * (1 - 0.45 * a) * mix(0.8, 1.6, clamp((heightK() - 0.55) / 0.95, 0, 1))))
  const nx = pr.x * aspect * 7
  const ny = pr.y * 5 - time * 1.2
  const nz = time * 0.5
  const e = 0.35
  const dnx = noise3(nx + e, ny, nz) - noise3(nx - e, ny, nz)
  const dny = noise3(nx, ny + e, nz) - noise3(nx, ny - e, nz)
  vel = vec2(vel + vec2(dny, -dnx) * vec2(0.16 / aspect, 0.06) * (0.3 + 1.2 * a))
  const moved = vec4(pr.x + vel.x * h, pr.y + vel.y * h, age, pr.w)
  const start = vec4(h3(idx, 0, 1), 0.01, plife(idx, 0) * h3(idx, 0, 4), 0)
  return first ? start : age > life ? born : moved
})
const wisps = buffer({ scale: 0.5, float: 16, filter: 'linear' })
const sprites = shapes(
  { count: 1, instances: PW * PH, cover: 3, draw: 'points', into: wisps, blend: 'add', clear: true },
  (vertex, instance) => {
    const c = vec2(mod(instance, PW), floor(instance / PW))
    const pr = vec4(parts.at(c))
    const idx = c.y * PW + c.x
    const life = plife(idx, pr.w)
    const a = clamp(pr.z / max(life, 0.01), 0, 1)
    const alive = pr.z >= 0 && pr.z <= life ? 1 : 0
    return {
      at: vec2(pr.x * 2 - 1, pr.y * 2 - 1),
      size: clamp((5 + 27 * sqrt(a)) * (size.y / 720), 1, 32),
      a: vec4(a, pr.w, idx, 1),
      hide: alive * useB() < 0.01,
    }
  },
  s => {
    const c = vec2(s.coord.x * 2 - 1, s.coord.y * 2 - 1)
    const a = s.a.x
    let m = exp(-(c.x * c.x * mix(2.5, 9, a) + (c.y + 0.1) * (c.y + 0.1) * 1.6))
    const w = noise3(c.x * 3 + s.a.z * 0.37, c.y * 2.4 - time * 2.6, s.a.y * 1.7 + s.a.z * 0.013)
    m = m * (0.3 + 0.7 * smoothstep(0.2 + 0.3 * a, 0.85, w + 0.3 * (1 - a))) * smoothstep(1, 0.6, length(c))
    const t = 1.25 * pow(1 - a, 1.3)
    const I = m * pow(1 - a, 1.2) * smoothstep(0, 0.2, a) * 0.05
    return vec4(vec3(flameColor(t, s.uv.x) * (power() * I)), 0)
  },
)

// D: a slab of fire one unit deep, seen in perspective, ten slices integrated
// with absorption, at a quarter of the sharpness
const volume = buffer({ scale: 0.28, float: 16, filter: 'linear' }, p => {
  const aspect = size.x / max(size.y, 1)
  const tt = time * speedK() * mix(1, 0.7, muted())
  const ro = vec3(0.5 * aspect, 0.22, -2.2)
  const rd = vec3(normalize(vec3((p.uv.x - 0.5) * aspect, p.uv.y - 0.22, 2.2)))
  const env = fuel(p.uv.x * NX, tt)
  let acc = vec3(0)
  let trans = 1
  for (let i = 0; i < 10; i++) {
    const z = -0.5 + (i + 0.5) / 10
    const q = vec3(ro + rd * ((z - ro.z) / rd.z))
    const inside = q.y >= 0 && q.x >= 0 && q.x <= aspect ? 1 : 0
    const n1 = fbm3(q.x * 7.5, q.y * 2.2 - tt * 1.4, q.z * 0.6 + tt * 0.4)
    const n2 = noise3(q.x * 11 + n1 * 1.5, q.y * 7.5 - tt * 3.4, q.z * 1.2 + tt * 0.9)
    const H = 0.236 * pow(heightK() / 0.85, 1.8) * (0.12 + 2.6 * pow(n1, 2.2)) * (0.35 + 0.8 * env) * mix(1, 0.45, flag(8))
    const body = clamp(1 - q.y / max(H, 0.001), 0, 1)
    const T = max(pow(body, 1.5) * (0.35 + n2) * (1 - 2 * z * z), 0) * inside
    acc = vec3(acc + flameColor(T, q.x / aspect) * (trans * pow(T, 2.4) * 2.6 * power() * 0.32))
    trans = trans * exp(-T * 0.2)
  }
  return vec4(vec3(acc * useD()), 1)
})

// Glow: the flame's light at a quarter of the sharpness, mipmapped (bloom)
// Claude at work: four pages that rise in the hot air while Claude thinks, their
// lines of print catching light one by one, and fall back to burn when it writes
// or stops. Texels 0 to 3 hold a page each (x, y, lines lit 0 to 1, burnt 0 to
// 1; y below 0 when it waits in the fire); texel 4 the seconds of thinking;
// texel 5 the age of the test page.
const flight: Buffer = buffer({ size: [6, 1], float: 32, filter: 'nearest' }, p => {
  const i = floor(p.cell.x)
  const me = vec4(flight.at(vec2(i, 0)))
  const h = dt > 0 ? min(dt, 0.1) : 0.033
  const thinking = v.mind > 0.8 ? 1 : 0
  const knock = clamp(v.mind - 1, 0, 1)
  const since = thinking > 0.5 ? vec4(flight.at(vec2(4, 0))).x + h : 0
  let x = me.x
  let y = me.y
  let lit = me.z
  let burn = me.w
  const waiting = y < -0.5 ? 1 : 0
  if (waiting > 0.5) {
    // one more page every five seconds of thinking, four by about 16 s
    if (thinking > 0.5 && since > 0.8 + i * 5) {
      x = 0.14 + 0.72 * h3(i, floor(time * 7), 21)
      y = 0.03
      lit = 0
      burn = 0
    }
  } else if (thinking < 0.5 || burn > 0) {
    // falling back, burning from its lower edge up, gone in under two seconds
    y = y - h * (0.1 + 0.3 * burn)
    burn = min(burn + h / 1.8, 1)
    if (burn > 0.999 || y < 0.01) {
      y = -1
      burn = 0
    }
  } else {
    // rising, faster for a moment at each tool call; the lines light from the top
    y = y + h * (0.03 + 0.008 * i) * (1 + 3 * knock)
    lit = min(lit + h / (9 + 2 * i), 1)
    if (y > 0.92) {
      y = -1
    }
  }
  // texel 5: seconds since /desktop-fourfiveone drop asked for a test page
  const dropAge = v.drop > 0.5 ? me.x + h : 0
  return first ? vec4(0.5, -1, 0, 0) : i > 4.5 ? vec4(dropAge, 0, 0, 0) : i > 3.5 ? vec4(since, 0, 0, 0) : vec4(x, y, lit, burn)
})

const bloom = buffer({ scale: 0.25, filter: 'mipmap' }, p => {
  const su = vec2(p.uv.x, p.uv.y / SIMH)
  const hh = heatAt(vec2(p.uv), size.x / max(size.y, 1), time * speedK() * mix(1, 0.7, muted()), 0)
  const eA = vec3(flameColor(hh, p.uv.x) * (pow(hh, 2.4) * 2 * power()))
  const e = vec3(eA * useA() + wisps.sample(p.uv).rgb * useB() + volume.sample(p.uv).rgb)
  return vec4(e, 1)
})

// Embers: three layers of sparks rising on the heat, each a short streak
function embers(uv: V2, aspect: number, tt: number, hgt: number): V3 {
  let col = vec3(0)
  for (const k of [0, 1, 2]) {
    const n = 18 + k * 14
    const rise = 0.09 + 0.05 * k
    const q = vec2(uv.x * aspect * n, (uv.y - tt * rise) * n)
    const cl = vec2(floor(q))
    const rnd = h3(cl.x + 31 * k, cl.y, 7 + k)
    const live = step(rnd, 0.05 + 0.02 * k)
    const sway = 0.22 * sin(tt * (1.3 + rnd * 2) + rnd * 40)
    const pos = vec2(0.5 + (h3(cl.x, cl.y + 5, k) - 0.5) * 0.5 + sway, 0.5 + (h3(cl.x + 9, cl.y, k) - 0.5) * 0.5)
    const d = vec2(fract(q) - pos)
    const r = 0.035 + 0.04 * h3(cl.x + 2, cl.y + 3, k)
    const g = exp(-(d.x * d.x) / (r * r) - (d.y * d.y) / (r * r * 7))
    const flick = 0.55 + 0.45 * sin(tt * (9 + rnd * 15) + rnd * 60)
    const fade = pow(smoothstep(0.48 * hgt + 0.08, 0.04, uv.y), 1.6) * smoothstep(0, 0.04, uv.y)
    const hot = blackbody(1500 + 1300 * h3(cl.x, cl.y, k + 11))
    col = vec3(col + hot * (g * live * flick * fade * (1.6 - 0.35 * k)))
  }
  return col
}

// Seven-segment digits for the Fahrenheit reading; bit k lights segment k (abcdefg)
const SEG = table([0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x71], 'int')
function segs(p: V2, d: number): number {
  const bits = SEG.at(d)
  const w = 0.13
  let m = 0
  // a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle
  const hx = max(abs(p.x - 0.5) - 0.36, 0)
  const vU = max(abs(p.y - 1.5) - 0.36, 0)
  const vD = max(abs(p.y - 0.5) - 0.36, 0)
  for (const k of [0, 1, 2, 3, 4, 5, 6]) {
    const on = (int(bits) >> k) & 1
    const dk =
      k === 0 ? length(vec2(hx, p.y - 2)) : k === 1 ? length(vec2(p.x - 1, vU)) : k === 2 ? length(vec2(p.x - 1, vD))
        : k === 3 ? length(vec2(hx, p.y)) : k === 4 ? length(vec2(p.x, vD)) : k === 5 ? length(vec2(p.x, vU)) : length(vec2(hx, p.y - 1))
    m = max(m, (on > 0 ? 1 : 0) * smoothstep(w, w * 0.55, dk))
  }
  return m
}
// "231°F": up to three digits, a degree ring and an F, its foot at (x0, y0) in points, u points a unit
function reading(pt: V2, x0: number, y0: number, u: number, value: number): number {
  const p = vec2((pt.x - x0) / u, (pt.y - y0) / u)
  const hd = floor(value / 100)
  const td = floor(mod(value, 100) / 10)
  const od = mod(value, 10)
  let m = 0
  m = max(m, (hd > 0.5 ? 1 : 0) * segs(vec2(p.x, p.y), hd))
  m = max(m, (value > 9.5 ? 1 : 0) * segs(vec2(p.x - 1.6, p.y), td))
  m = max(m, segs(vec2(p.x - 3.2, p.y), od))
  const ring = abs(length(vec2(p.x - 4.85, p.y - 1.75)) - 0.28)
  m = max(m, smoothstep(0.11, 0.06, ring))
  m = max(m, segs(vec2(p.x - 5.5, p.y), 10))
  return m
}

// A printed book page at (xc, yc), turned by a, burnt b from its lower edge up,
// its top lines lit (lit, 0 to 1, glowing at glow), scaled by k. Returns the
// paper left (x), the glow of its burn rim and lit lines (y), the char above the
// rim (z) and its print (w).
function sheet(uv: V2, aspect: number, xc: number, yc: number, a: number, b: number, t: number, lit: number, glow: number, k: number, framed: number, seed: number): V4 {
  const d = vec2((uv.x - xc) * aspect, uv.y - yc)
  const q = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a))
  const hw = 0.05 * k * (1 - 0.3 * b)
  const hh = 0.066 * k * (1 - 0.15 * b)
  const inside = smoothstep(0.0015, -0.0015, max(abs(q.x) - hw, abs(q.y) - hh))
  // 0 at the page's foot, 1 at its head, ragged by noise
  const up = (q.y / hh) * 0.5 + 0.5 + 0.25 * (noise2(q.x * 80 / k + t, q.y * 80 / k) - 0.5)
  const line = b * 1.3 - 0.05
  const left = smoothstep(line - 0.015, line + 0.015, up)
  const burning = b > 0 ? 1 : 0
  const rim = inside * exp(-pow((up - line) / 0.045, 2)) * burning
  const char = inside * left * smoothstep(line + 0.2, line, up) * burning
  // 24 lines of print inside the margins, set like a book: a grid of letter
  // cells filled to both margins (justified), single spaces between words of
  // one to a dozen letters, a small white between letters, an ascender now and
  // then; short last lines of paragraphs and indented first lines. The stroke is
  // about one pixel thick, kept smooth however the page turns.
  const NL = 24
  const row = ((q.y + hh) / (hh * 2)) * NL
  const ln = floor(row)
  const fw = max(fwidth(row), 0.0001)
  const half = clamp(0.55 * fw, 0.16, 0.3)
  const u = (q.x + hw * 0.8) / (hw * 1.6)
  const fu = max(fwidth(u), 0.0001)
  const LC = 29
  const lc = u * LC
  const cell = floor(lc)
  const lf = fract(lc)
  const fl = fu * LC
  const blank = h3(cell + seed, ln, 31) < 0.2 && h3(cell - 1 + seed, ln, 31) >= 0.2 ? 1 : 0
  const letter = smoothstep(0, fl, lf) * smoothstep(0.82 + 0.5 * fl, 0.82 - 0.5 * fl, lf) * (1 - blank)
  // an ascender reaches above the line on about one letter in five
  const tall = h3(cell + seed, ln, 34) < 0.22 ? 0.7 * fw : 0
  const off = fract(row) - 0.5
  const reach = off > 0 ? half + tall : half
  const band = smoothstep(reach + 0.5 * fw, reach - 0.5 * fw, abs(off))
  const ends = h3(ln, seed, 32) < 0.17 ? 1 : 0
  const after = h3(ln + 1, seed, 32) < 0.17 ? 1 : 0
  const stop = ends > 0.5 ? 0.25 + 0.5 * h3(ln, seed, 33) : 1.02
  const start = after > 0.5 ? 0.07 : -0.02
  const span = smoothstep(start, start + fu, u) * smoothstep(stop, stop - fu, u)
  const glyphs = 0.55 + 0.45 * h3(cell + seed, ln, 35)
  const margin = smoothstep(hw * 0.84, hw * 0.78, abs(q.x)) * smoothstep(-hh * 0.86, -hh * 0.8, q.y) * smoothstep(hh * 0.8, hh * 0.74, q.y)
  const ink = band * letter * span * margin
  // reading order: the top line first, each fading in over its own share
  const rank = NL - 1 - ln
  const shown = smoothstep(rank, rank + 1, lit * NL)
  // its edge shaded (framed 1), so the page still shows over the paper in light mode
  const edge = framed * max(smoothstep(hw * 0.9, hw, abs(q.x)), smoothstep(hh * 0.92, hh, abs(q.y))) * 0.55
  return vec4(inside * left, rim + inside * left * ink * shown * glow, char, inside * max(ink * glyphs, edge))
}

// The soft shadow a page casts on the paper (light mode): its rectangle, offset
// down and right, blurred, shrinking as the page burns away.
function shade(uv: V2, aspect: number, xc: number, yc: number, a: number, b: number, k: number): number {
  const d = vec2((uv.x - xc) * aspect - 0.002, uv.y - yc + 0.004)
  const q = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a))
  const hw = 0.05 * k
  const hh = 0.066 * k
  const e = vec2(abs(q) - vec2(hw, hh))
  const sd = length(max(e, vec2(0, 0))) + min(max(e.x, e.y), 0)
  return (1 - smoothstep(-0.006, 0.006, sd)) * 0.38 * (1 - b)
}

// The pages dropped by a press: each falls from where it was pressed, swaying, onto
// the fire in half a second, then burns from its lower edge up.
function fallen(uv: V2, aspect: number, sh: Box<number>, wx: number, wy: number, t: number, on: number): V4 {
  const drop = smoothstep(0, 0.5, t)
  const yc = mix(wy, 0.06, drop * drop)
  const xc = wx + 0.015 * sin(t * 7)
  const a = 0.45 * sin(t * 6 + wx * 20) * (1 - drop) + 0.2
  const b = clamp((t - 0.35) / 0.85, 0, 1)
  sh.v = max(sh.v, shade(uv, aspect, xc, yc, a, b, 1) * on)
  return vec4(vec4(sheet(uv, aspect, xc, yc, a, b, t, 0, 0, 1, 0, floor(wx * 977))) * on)
}
function pages(uv: V2, aspect: number, sh: Box<number>): V4 {
  let out = vec4(0)
  for (const ptr of pointers) {
    const t = ptr.age
    const on = (ptr.down > 0.5 ? 1 : 0) * (t < 1.3 ? 1 : 0) * flag(2)
    out = vec4(max(out, vec4(fallen(uv, aspect, sh, ptr.where.x, ptr.where.y, t, on))))
  }
  // the test page of /desktop-fourfiveone drop, from the window's middle
  const td = vec4(flight.at(vec2(5, 0))).x
  out = vec4(max(out, vec4(fallen(uv, aspect, sh, 0.5, 0.6, td, td > 0 && td < 1.3 ? 1 : 0))))
  return out
}

// The pages Claude's work lifts: smaller, swaying on the hot air, see-through
// near the fire and near the top; tumbling as they fall and burn.
function flyers(uv: V2, aspect: number, sh: Box<number>): V4 {
  let out = vec4(0)
  const knock = clamp(v.mind - 1, 0, 1)
  for (const i of [0, 1, 2, 3]) {
    const st = vec4(flight.at(vec2(i, 0)))
    const on = (st.y > -0.5 ? 1 : 0) * smoothstep(0.02, 0.09, st.y) * smoothstep(0.92, 0.78, st.y) * 0.8
    const xc = st.x + 0.03 * sin(time * (0.55 + 0.13 * i) + i * 2.1)
    const a = 0.3 * sin(time * (0.45 + 0.1 * i) + i * 1.7) + st.w * 2.4 * sin(time * 2.6 + i)
    out = vec4(max(out, vec4(sheet(uv, aspect, xc, st.y, a, st.w, time + i, st.z, 0.7 + 1.2 * knock, 0.55 + 0.08 * i, 0, i * 13 + floor(st.x * 977))) * on))
    sh.v = max(sh.v, shade(uv, aspect, xc, st.y, a, st.w, 0.55 + 0.08 * i) * on)
  }
  return out
}

const fire = picture(px => {
  const uv = vec2(px.uv)
  const aspect = size.x / max(size.y, 1)
  const sp = speedK() * mix(1, 0.7, muted())
  const tt = time * sp
  const cold = flag(8)
  const hgt = heightK()
  // Light mode: forced (+16), or read off the still picture under the shader,
  // whose ground turns white when the app shows light (scene.ts); +64 forces dark
  const light = clamp(max(flag(16), step(0.5, scene.sample(vec2(0.004, 0.004)).r)) - flag(64), 0, 1)

  // Heat haze: the air above the fire trembles
  const lowGlow = vec4(bloom.sample(uv, 4.5))
  const shimmer = dot(lowGlow.rgb, vec3(0.33)) * flag(32)
  const hz = vec2((noise3(uv.x * aspect * 22, uv.y * 18 - tt * 2.4, tt) - 0.5) * 0.006, (noise3(uv.x * aspect * 22 + 7, uv.y * 18 - tt * 2.4, tt + 3) - 0.5) * 0.008)
  const huv = vec2(uv + hz * clamp(shimmer * 2.2, 0, 1))

  // The ground: blue-black night, or paper
  const vig = smoothstep(1.25, 0.25, length(vec2((uv.x - 0.5) * 1.3, uv.y - 0.55)))
  const night = vec3(mix(vec3(0.012, 0.016, 0.03), vec3(0.03, 0.04, 0.068), vig))
  const fib = noise2(huv.x * aspect * 260, huv.y * 60) * 0.6 + noise2(huv.x * aspect * 40 + 9, huv.y * 120) * 0.4
  const paper = vec3(vec3(0.94, 0.912, 0.855) * (0.965 + 0.06 * fib) * (0.93 + 0.07 * vig))
  // the scorched edge of the page: char under a ragged line, toasted paper above it
  const edgeY = (0.028 + 0.02 * hgt) * mix(1, 0.6, cold) + 0.018 * (noise2(uv.x * aspect * 9, tt * 0.04) * 0.65 + noise2(uv.x * aspect * 23, 5) * 0.35 - 0.5)
  const char = smoothstep(edgeY + 0.006, edgeY - 0.004, uv.y)
  const toast = pow(smoothstep(edgeY + 0.3 * hgt, edgeY, uv.y), 1.4)
  let ground = vec3(mix(paper, paper * vec3(0.62, 0.42, 0.26), toast * 0.7))
  ground = vec3(mix(ground, vec3(mix(vec3(0.1, 0.06, 0.035), vec3(0.03, 0.02, 0.015), smoothstep(edgeY, 0, uv.y))), char))
  let col = vec3(mix(night, ground, light))

  // Context gauge, I: a heat halo behind the fire, from dull red to white heat at
  // the threshold, breathing past it
  const fl = v.fill
  const gauge = flag(4)
  const pulse = fl > 1 ? 0.75 + 0.25 * sin(time * 2.2) : 1
  const gT = blackbody(900 + 5600 * pow(clamp(fl, 0, 1.2), 1.3))
  const haloShape = exp(-uv.y / (0.2 + 0.12 * hgt)) * (0.75 + 0.25 * noise2(uv.x * aspect * 1.5, time * 0.1))
  const haloA = haloShape * (0.05 + 0.15 * clamp(fl, 0, 1.2)) * pulse * gauge
  col = vec3(mix(col + gT * (haloA * 0.9), col * mix(vec3(1), vec3(gT * 0.55 + 0.45), haloA * 1.4), light))

  // Smoke: grey wisps over the night, a brown-grey stain on paper
  const sm = soot.sample(vec2(huv.x, clamp(huv.y / SIMH, 0, 1))).x
  const smk = clamp(sm * (0.6 + 0.8 * noise3(uv.x * aspect * 6, uv.y * 5 - tt * 0.6, tt * 0.2)), 0, 1)
  col = vec3(mix(col + vec3(0.11, 0.115, 0.13) * smk * 0.35, col * (1 - 0.16 * smk), light))

  // The fire: a back layer, slower, taller and soft, then the main one
  const back = heatAt(vec2(huv.x * 0.8 + 0.31, huv.y * 0.82), aspect, tt * 0.7, 1) * 0.75
  const main = heatAt(huv, aspect, tt, 0)
  const eB = vec3(flameColor(back * 0.85, uv.x + 0.2) * (pow(back, 2.6) * 1.6 * power()))
  const eM = vec3(flameColor(main, uv.x) * (pow(main, 2.4) * 2.8 * power()))
  // bloom, at two widths
  const glow = vec3(bloom.sample(uv, 2.5).rgb * 0.22 + bloom.sample(uv, 4.5).rgb * 0.14)
  // the ember bed: a thin, flickering line where the page burns
  const rim = exp(-pow((uv.y - edgeY) / 0.0032, 2)) * smoothstep(0.35, 0.75, noise3(uv.x * aspect * 18, tt * 0.6, 1)) * (0.5 + 0.5 * noise3(uv.x * aspect * 70, tt * 3, 2)) * mix(1, 0.55, cold) * mix(0.15, 1, light)
  const eR = vec3(flameColor(0.75, uv.x) * (rim * 1.4 * power()))
  const sparks = vec3(embers(uv, aspect, tt, hgt) * (flag(1) * mix(1, 0.6, cold)))
  const cast = box(0)
  const pg = vec4(max(vec4(pages(uv, aspect, cast)), vec4(flyers(uv, aspect, cast))))
  const flames = vec3((eB + eM) * useA() + wisps.sample(uv).rgb * useB() + volume.sample(huv).rgb)
  let em = vec3((flames + eR) + glow * glowK() + sparks)

  // Context gauge, II: the burn front along the bottom edge, at fill across;
  // past the threshold the whole edge is alight
  const bandH = 3.5 / max(size.y, 1)
  const front = clamp(fl, 0, 1)
  const band = smoothstep(bandH, bandH * 0.4, uv.y)
  const burnt = smoothstep(front + 0.002, front - 0.002, uv.x)
  const lip = exp(-pow((uv.x - front) * aspect / 0.006, 2)) * (fl > 1 ? 0 : 1)
  const smoulder = noise3(uv.x * aspect * 140, tt * 1.5, 3) * burnt
  const over = fl > 1 ? pulse : 0
  em = vec3(em + blackbody(1700) * (band * gauge * (lip * 3 + smoulder * 0.35 + over * 0.8)))
  const charBand = band * gauge * burnt * light

  // Muted: less color and less light, the fire as a backdrop
  const m0 = dot(em, vec3(0.2126, 0.7152, 0.0722))
  em = vec3(mix(em, vec3(mix(vec3(m0), em, 0.55) * 0.5), muted()))

  // Filmic tone map of the light, then laid over the ground: added on the night,
  // over the paper with its own shadow (light on white would vanish)
  const ec = vec3(em * exposureK())
  const tm = vec3(pow(clamp((ec * (ec * 2.51 + 0.03)) / (ec * (ec * 2.43 + 0.59) + 0.14), 0, 1), vec3(0.4545)))
  const lum = dot(tm, vec3(0.2126, 0.7152, 0.0722))
  const cover = clamp(lum * 2.4, 0, 0.97) * light
  col = vec3(col * (1 - cover) + tm)
  // the dropped page: cream paper, charring above the burn line, a glowing rim
  // the pages' soft shadow on the paper, under them
  col = vec3(mix(col, col * vec3(0.55, 0.45, 0.36), cast.v * light * (1 - pg.x)))
  const paperInk = vec3(mix(vec3(0.93, 0.9, 0.82), vec3(0.17, 0.15, 0.13), pg.w * 0.85))
  const leaf = vec3(mix(paperInk, vec3(0.16, 0.09, 0.05), pg.z))
  col = vec3(mix(col, leaf, pg.x * 0.97) + vec3(1, 0.52, 0.16) * (pg.y * 1.1))
  col = vec3(mix(col, vec3(0.08, 0.05, 0.03), charBand * 0.85))

  // Context gauge, III: the reading, the context in thousands of tokens shown as
  // degrees Fahrenheit (231K of context reads 231 °F)
  const deg = min(floor(v.kilo + 0.5), 999)
  const u = 6
  const rd = reading(px.point, size.x - 9 * u - 18, 12 + bandH * size.y, u, deg) * gauge
  const ink = vec3(mix(vec3(gT * 0.85 + 0.15) * mix(0.55, 0.9, smoothstep(0.95, 1.05, fl)), vec3(0.3, 0.14, 0.06), light))
  col = vec3(mix(col, ink, rd * mix(0.75, 0.85, light)))

  const dith = (h3(px.pixel.x, px.pixel.y, floor(time * 60)) - 0.5) / 255
  return vec4(vec3(clamp(col, 0, 1) + dith), 1)
})

export default shader({ fps: 30, passes: [flow, soot, parts, wisps, sprites, volume, flight, bloom, fire] })
