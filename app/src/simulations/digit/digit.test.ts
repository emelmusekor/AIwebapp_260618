import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { preprocess, centerOfMass, type Stroke, type Pt } from './preprocess'
import { parseModel, predict, TEST_CORRECT, TEST_TOTAL } from './network'
import { DIGIT_SAMPLES } from './samples'

const file = readFileSync(new URL('../../../public/models/digit-mlp.bin', import.meta.url))
const model = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)

function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 48271) % 2147483647) / 2147483647
}

/** 마우스로 쓴 것처럼 기울기, 크기, 위치, 손 떨림을 준다 */
function wobble(strokes: Stroke[], rand: () => number): Stroke[] {
  const angle = (rand() - 0.5) * 0.28
  const size = 0.6 + rand() * 2.8
  const wide = 0.8 + rand() * 0.4
  const ox = rand() * 150
  const oy = rand() * 150
  return strokes.map((s) => {
    const dense = s.flatMap((p, i): Pt[] => {
      const q = s[i + 1] ?? p
      return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]
    })
    return dense.map(([x, y]): Pt => {
      const dx = (x - 50) * wide
      const dy = y - 50
      return [
        ox + size * (dx * Math.cos(angle) - dy * Math.sin(angle) + 50 + (rand() - 0.5) * 2.5),
        oy + size * (dx * Math.sin(angle) + dy * Math.cos(angle) + 50 + (rand() - 0.5) * 2.5),
      ]
    })
  })
}

describe('숫자 인식', () => {
  it('그림을 28×28로 바꾸고 무게 중심을 가운데에 둔다', () => {
    const x = preprocess([[[300, 40], [330, 200]]])!
    expect(x.length).toBe(784)
    const [cx, cy] = centerOfMass(x)
    expect(Math.abs(cx - 14)).toBeLessThan(0.3)
    expect(Math.abs(cy - 14)).toBeLessThan(0.3)
    expect(preprocess([])).toBeNull()
  })

  it('점 하나도 오류 없이 받는다', () => {
    const { probs } = predict(model, preprocess([[[10, 10]]])!)
    expect(probs.reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })

  it('MNIST 시험 정확도가 97%를 넘는다', () => {
    expect(TEST_CORRECT / TEST_TOTAL).toBeGreaterThan(0.97)
  })

  it('손으로 쓴 모양의 그림 200개를 90% 넘게 맞힌다', () => {
    const rand = seeded(7)
    let total = 0
    let right = 0
    const wrong: string[] = []
    DIGIT_SAMPLES.forEach((styles, digit) => styles.forEach((strokes, style) => {
      for (let n = 0; n < 10; n++) {
        const { probs } = predict(model, preprocess(wobble(strokes, rand))!)
        const guess = probs.indexOf(Math.max(...probs))
        total++
        if (guess === digit) right++
        else wrong.push(`${digit}(모양 ${style + 1})→${guess}`)
      }
    }))
    console.log(`손글씨 모양 시험: ${right}/${total}`, wrong.join(' '))
    expect(total).toBe(200)
    expect(right / total).toBeGreaterThan(0.9)
  })
})
