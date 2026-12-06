// Event Horizon's shader: grab the sky and spin it around the black hole, with
// momentum, tip it toward you like a disk in 3D, and a glow with two orbiting sparks around the box you type in.
//
// mode 0 is home (the hole in the middle; drag anywhere), mode 1 is the chat
// (the hole in the top right; drag on open space only, so selecting text in
// the conversation never spins it). The numbers match scene.ts.
import {
  PI,
  abs,
  atan,
  buffer,
  clamp,
  composer,
  cos,
  dt,
  exp,
  length,
  max,
  min,
  mix,
  mod,
  picture,
  pointers,
  scene,
  shader,
  sin,
  sqrt,
  size,
  smoothstep,
  step,
  still,
  time,
  values,
  vec2,
  vec3,
  vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ mode: [0, 1] })

// The scene is 1600 x 1000 units, sliced to fill the window: `unit` points a unit.
function unit(): number {
  return max(size.x / 1600, size.y / 1000)
}

// The hole's center in points, y up.
function center(): vec2 {
  const k = unit()
  const home = vec2(size.x * 0.5, size.y * 0.5)
  const corner = vec2(size.x * 0.5 + 530 * k, size.y * 0.5 + 310 * k)

  return vec2(mix(home, corner, v.mode))
}

// x: how far the sky has turned, in radians; y: how fast it turns now;
// z: how far the disk is tipped toward you, in radians; w: how fast it tips.
// Drag around the hole to spin it; drag toward or away from it to tip it.
const spin: Buffer = buffer({ size: [1, 1], float: 32 }, () => {
  const last = spin.at(vec2(0, 0))
  const c = center()
  const K = unit() * 1000
  let pull = 0
  let tip = 0
  let held = 0

  for (const q of pointers) {
    const a = vec2(vec2(q.where.x * size.x, q.where.y * size.y) - c)
    const b = vec2(vec2(q.where.z * size.x, q.where.w * size.y) - c)
    const turned = mod(atan(a.y, a.x) - atan(b.y, b.x) + PI, 2 * PI) - PI
    const pressed = q.down * (1 - step(0.0001, q.gone)) * step(0.0001, q.age)
    const allowed = mix(1, 1 - q.over, v.mode)
    const weight = pressed * allowed * step(30, length(a)) * step(30, length(b))
    // Up and down moves tip the disk, most where they point at the hole.
    const toward = abs(a.y) / max(length(a), 1)

    pull = pull + turned * weight
    tip = tip + ((a.y - b.y) / K) * 2.4 * toward * weight
    held = max(held, weight)
  }
  const resting = 0.035 * (1 - still)
  const coasting = mix(resting, last.y, exp(-dt * 0.6))
  const following = mix(last.y, clamp(pull / max(dt, 0.001), -9, 9), 0.5)
  const speed = mix(coasting, following, held)
  const angle = last.x + mix(speed * dt, pull, held)

  // Let go and the tip rocks on a moment, then eases back to face-on.
  const tipCoast = last.w * exp(-dt * 2.5)
  const tipFollow = mix(last.w, clamp(tip / max(dt, 0.001), -4, 4), 0.5)
  const tipSpeed = mix(tipCoast, tipFollow, held)
  const tipped = clamp(last.z + mix(tipSpeed * dt, tip, held), -1.15, 1.15)
  const settled = mix(tipped * (1 - (1 - exp(-dt * 0.35)) * (1 - still)), tipped, held)

  return vec4(angle, speed, settled, tipSpeed)
})

const GOLD = vec3(0.96, 0.76, 0.48)
const WHITE = vec3(1, 0.97, 0.92)

export default shader({
  passes: [
    spin,
    picture(p => {
      const k = unit()
      const K = k * 1000
      const c = center()
      const point = vec2(p.uv * size)
      const d = vec2(point - c)

      // The hole and the greeting stay put; the field between the inner and
      // outer rings turns, tipped like a disk seen at an angle; past the outer
      // ring the sky stays put, pulled in to fill the room the tipped disk left.
      const state = spin.at(vec2(0, 0))
      const t = state.z
      const ct = cos(t)
      const oval = length(vec2(d.x / mix(1.25, 1, v.mode), d.y)) / K
      const inner = smoothstep(mix(0.17, 0.075, v.mode), mix(0.26, 0.11, v.mode), oval)
      const ring = mix(385, 315, v.mode) * k
      // On the disk: undo the tip, so the hole itself stays round.
      const flat = vec2(mix(d, vec2(d.x, d.y / ct), inner))
      const onDisk = 1 - smoothstep(ring - 0.012 * K, ring + 0.006 * K, length(flat))
      const a = -state.x * inner
      const turned = vec2(flat.x * cos(a) - flat.y * sin(a), flat.x * sin(a) + flat.y * cos(a))
      // The near half of the tipped disk a touch brighter, the far half dimmer.
      const near = 1 - 0.28 * sin(t) * (flat.y / ring) * inner
      const disk = vec3(scene.sample(vec2((c + turned) / size)).rgb * near)
      // Off the disk: the sky just past the ring, squeezed into the gap.
      const len = max(length(d), 0.001)
      const dir = vec2(d / len)
      const rim = ring / sqrt(dir.x * dir.x + (dir.y * dir.y) / (ct * ct))
      const far = ring + 0.1 * K
      const gap = clamp((len - rim) / max(far - rim, 1), 0, 1)
      const reach = mix(len, mix(ring + 0.025 * K, far, gap), step(len, far) * step(0.0001, abs(t)))
      const skyColor = vec3(scene.sample(vec2((c + dir * reach) / size)).rgb)
      const color = vec3(mix(skyColor, disk, onDisk))

      // The box you type in: a soft gold halo and two sparks running round it.
      const lo = vec2(composer.x * size.x, composer.y * size.y)
      const hi = vec2(composer.z * size.x, composer.w * size.y)
      const has = step(1, hi.x - lo.x)
      const mid = vec2((lo + hi) * 0.5)
      const half = vec2(max(vec2((hi - lo) * 0.5), vec2(1, 1)))
      const corner = 16
      const qq = vec2(abs(point - mid) - half + corner)
      const edgeDistance = length(vec2(max(qq, vec2(0, 0)))) + min(max(qq.x, qq.y), 0) - corner
      const outside = smoothstep(-1, 1.5, edgeDistance)
      const away = max(edgeDistance, 0)
      const halo = exp(-away / 18) * 0.28 * outside
      const around = atan((point.y - mid.y) / half.y, (point.x - mid.x) / half.x)
      const run = time * 0.55 * (1 - still)
      const s1 = mod(around - run + PI, 2 * PI) - PI
      const s2 = mod(around - run, 2 * PI) - PI
      const edge = exp(-away / 6) * outside
      const sparks = vec3(GOLD * exp((-s1 * s1) / 0.035) * 0.95 + WHITE * exp((-s2 * s2) / 0.035) * 0.7)
      const glow = vec3((GOLD * halo + sparks * edge) * has)

      return vec4(color + glow, 1)
    }),
  ],
})
