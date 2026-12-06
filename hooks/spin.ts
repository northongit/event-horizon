// Event Horizon's shader: grab the sky and spin it around the black hole, with
// momentum, and a glow with two orbiting sparks around the box you type in.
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

// x: how far the sky has turned, in radians; y: how fast it turns now.
const spin: Buffer = buffer({ size: [1, 1], float: 32 }, () => {
  const last = spin.at(vec2(0, 0))
  const c = center()
  let pull = 0
  let held = 0

  for (const q of pointers) {
    const a = vec2(vec2(q.where.x * size.x, q.where.y * size.y) - c)
    const b = vec2(vec2(q.where.z * size.x, q.where.w * size.y) - c)
    const turned = mod(atan(a.y, a.x) - atan(b.y, b.x) + PI, 2 * PI) - PI
    const pressed = q.down * (1 - step(0.0001, q.gone)) * step(0.0001, q.age)
    const allowed = mix(1, 1 - q.over, v.mode)
    const weight = pressed * allowed * step(30, length(a)) * step(30, length(b))

    pull = pull + turned * weight
    held = max(held, weight)
  }
  const resting = 0.035 * (1 - still)
  const coasting = mix(resting, last.y, exp(-dt * 0.6))
  const following = mix(last.y, clamp(pull / max(dt, 0.001), -9, 9), 0.5)
  const speed = mix(coasting, following, held)
  const angle = last.x + mix(speed * dt, pull, held)

  return vec4(angle, speed, 0, 1)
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
      // outer rings turns; past the outer ring the sky stays put.
      const oval = length(vec2(d.x / mix(1.25, 1, v.mode), d.y)) / K
      const inner = smoothstep(mix(0.17, 0.075, v.mode), mix(0.26, 0.11, v.mode), oval)
      const ring = mix(385, 315, v.mode) * k
      const outer = 1 - smoothstep(ring - 0.012 * K, ring + 0.02 * K, length(d))
      const a = -spin.at(vec2(0, 0)).x * inner * outer
      const turned = vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a))
      const color = scene.sample(vec2((c + turned) / size))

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

      return vec4(color.rgb + glow, 1)
    }),
  ],
})
