/** 점 두 종류를 나누는 작은 다층 신경망. 은닉층은 tanh, 출력은 sigmoid, 손실은 교차 엔트로피, 작은 묶음 경사하강. */

export interface Sample { x: number; y: number; label: 0 | 1 } // x, y는 -1..1
export type DataName = 'circle' | 'xor' | 'spiral'

export interface Net {
  sizes: number[]
  w: Float64Array[] // 층마다 [다음 뉴런 × 이전 뉴런]
  b: Float64Array[]
  rand: () => number
}

export function seeded(seed: number) {
  let s = (seed % 2147483646) + 1
  return () => (s = (s * 48271) % 2147483647) / 2147483647
}

export function createNet(layers: number, width: number, seed = 1): Net {
  const sizes = [2, ...Array<number>(layers).fill(width), 1]
  const rand = seeded(seed * 7919)
  rand()
  const w: Float64Array[] = []
  const b: Float64Array[] = []
  for (let l = 1; l < sizes.length; l++) {
    const span = Math.sqrt(6 / (sizes[l] + sizes[l - 1]))
    w.push(Float64Array.from({ length: sizes[l] * sizes[l - 1] }, () => (rand() * 2 - 1) * span))
    b.push(Float64Array.from({ length: sizes[l] }, () => (rand() - 0.5) * 0.4))
  }
  return { sizes, w, b, rand }
}

/** 층마다의 출력. 마지막 원소의 첫 값이 '주황일 확률' */
export function forward(net: Net, x: number, y: number): Float64Array[] {
  const acts = [Float64Array.of(x, y)]
  for (let l = 0; l < net.w.length; l++) {
    const prev = acts[l]
    const out = new Float64Array(net.sizes[l + 1])
    const last = l === net.w.length - 1
    for (let j = 0; j < out.length; j++) {
      let z = net.b[l][j]
      for (let i = 0; i < prev.length; i++) z += net.w[l][j * prev.length + i] * prev[i]
      out[j] = last ? 1 / (1 + Math.exp(-z)) : Math.tanh(z)
    }
    acts.push(out)
  }
  return acts
}

export const output = (net: Net, x: number, y: number) => forward(net, x, y)[net.w.length][0]

function update(net: Net, batch: Sample[], lr: number) {
  const gw = net.w.map((a) => new Float64Array(a.length))
  const gb = net.b.map((a) => new Float64Array(a.length))
  for (const p of batch) {
    const acts = forward(net, p.x, p.y)
    // 교차 엔트로피 + sigmoid의 출력층 기울기는 (예측 - 정답)
    let delta = Float64Array.of(acts[net.w.length][0] - p.label)
    for (let l = net.w.length - 1; l >= 0; l--) {
      const prev = acts[l]
      const next = new Float64Array(prev.length)
      for (let j = 0; j < delta.length; j++) {
        gb[l][j] += delta[j]
        for (let i = 0; i < prev.length; i++) {
          const k = j * prev.length + i
          gw[l][k] += delta[j] * prev[i]
          next[i] += delta[j] * net.w[l][k]
        }
      }
      if (l > 0) for (let i = 0; i < next.length; i++) next[i] *= 1 - prev[i] * prev[i]
      delta = next
    }
  }
  const step = lr / batch.length
  net.w.forEach((a, l) => { for (let k = 0; k < a.length; k++) a[k] -= step * gw[l][k] })
  net.b.forEach((a, l) => { for (let k = 0; k < a.length; k++) a[k] -= step * gb[l][k] })
}

/** 모든 점을 섞어 한 번씩 보여 준다(1에포크) */
export function trainEpoch(net: Net, data: Sample[], lr: number, batch = 10) {
  const order = data.slice()
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(net.rand() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  for (let i = 0; i < order.length; i += batch) update(net, order.slice(i, i + batch), lr)
}

export function evaluate(net: Net, data: Sample[]): { loss: number; accuracy: number } {
  if (!data.length) return { loss: 0, accuracy: 0 }
  let loss = 0
  let right = 0
  for (const p of data) {
    const q = Math.min(1 - 1e-9, Math.max(1e-9, output(net, p.x, p.y)))
    loss -= p.label ? Math.log(q) : Math.log(1 - q)
    if ((q >= 0.5 ? 1 : 0) === p.label) right++
  }
  return { loss: loss / data.length, accuracy: right / data.length }
}

export function makeData(name: DataName, seed = 3): Sample[] {
  const rand = seeded(seed)
  const jitter = (s: number) => (rand() - 0.5) * s
  if (name === 'circle') {
    return Array.from({ length: 160 }, (_, i) => {
      const label = (i % 2) as 0 | 1
      const r = label ? rand() * 0.38 : 0.62 + rand() * 0.28
      const a = rand() * Math.PI * 2
      return { x: r * Math.cos(a), y: r * Math.sin(a), label }
    })
  }
  if (name === 'xor') {
    return Array.from({ length: 160 }, (_, i) => {
      const sx = i % 4 < 2 ? 1 : -1
      const sy = i % 2 ? 1 : -1
      return { x: sx * (0.12 + rand() * 0.75), y: sy * (0.12 + rand() * 0.75), label: (sx * sy > 0 ? 1 : 0) as 0 | 1 }
    })
  }
  return Array.from({ length: 160 }, (_, i) => {
    const label = (i % 2) as 0 | 1
    const t = Math.floor(i / 2) / 80
    const r = 0.08 + t * 0.84
    const a = t * Math.PI * 2.6 + label * Math.PI
    return { x: r * Math.cos(a) + jitter(0.05), y: r * Math.sin(a) + jitter(0.05), label }
  })
}
