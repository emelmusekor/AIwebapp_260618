/** 입력 784, 숨은 층 128(ReLU), 출력 10(softmax). 가중치는 scripts/train_digit_mlp.py가 만든다. */
import meta from './model-meta.json'

export const HIDDEN = meta.hidden
export const TEST_CORRECT = meta.testCorrect
export const TEST_TOTAL = meta.testTotal

export interface DigitModel {
  w1: Int8Array // [입력 × 숨은]
  w2: Int8Array // [숨은 × 10]
  b1: Float32Array
  b2: Float32Array
  s1: number
  s2: number
}

export function parseModel(buf: ArrayBuffer): DigitModel {
  const n1 = 784 * HIDDEN
  const n2 = HIDDEN * 10
  if (buf.byteLength !== n1 + n2 + (HIDDEN + 10) * 4) throw new Error('가중치 파일 크기가 다릅니다')
  return {
    w1: new Int8Array(buf, 0, n1),
    w2: new Int8Array(buf, n1, n2),
    b1: new Float32Array(buf.slice(n1 + n2, n1 + n2 + HIDDEN * 4)),
    b2: new Float32Array(buf.slice(n1 + n2 + HIDDEN * 4)),
    s1: meta.scales[0],
    s2: meta.scales[1],
  }
}

export function predict(model: DigitModel, x: Float32Array): { probs: number[]; hidden: Float32Array } {
  const hidden = new Float32Array(HIDDEN)
  for (let i = 0; i < 784; i++) {
    const v = x[i] * model.s1
    if (!v) continue
    for (let j = 0; j < HIDDEN; j++) hidden[j] += v * model.w1[i * HIDDEN + j]
  }
  for (let j = 0; j < HIDDEN; j++) hidden[j] = Math.max(0, hidden[j] + model.b1[j])
  const z = Array.from({ length: 10 }, (_, k) => {
    let sum = 0
    for (let j = 0; j < HIDDEN; j++) sum += hidden[j] * model.w2[j * 10 + k]
    return sum * model.s2 + model.b2[k]
  })
  const max = Math.max(...z)
  const e = z.map((v) => Math.exp(v - max))
  const total = e.reduce((a, b) => a + b, 0)
  return { probs: e.map((v) => v / total), hidden }
}

let cache: Promise<DigitModel> | null = null
export function loadModel(): Promise<DigitModel> {
  cache ??= fetch(`${import.meta.env.BASE_URL}models/digit-mlp.bin`)
    .then((r) => {
      if (!r.ok) throw new Error(`가중치 파일을 받지 못했습니다 (${r.status})`)
      return r.arrayBuffer()
    })
    .then(parseModel)
    .catch((e) => {
      cache = null
      throw e
    })
  return cache
}
