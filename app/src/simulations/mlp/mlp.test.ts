import { describe, expect, it } from 'vitest'
import { createNet, trainEpoch, evaluate, makeData, output } from './mlp'

function learn(layers: number, width: number, data: 'circle' | 'xor' | 'spiral', rate: number, epochs: number) {
  const net = createNet(layers, width, 1)
  const points = makeData(data)
  for (let i = 0; i < epochs; i++) trainEpoch(net, points, rate)
  return evaluate(net, points).accuracy
}

describe('작은 신경망', () => {
  it('은닉층이 없으면 동그라미를 못 나눈다', () => {
    expect(learn(0, 1, 'circle', 0.1, 300)).toBeLessThan(0.75)
  })
  it('은닉층 하나로 동그라미와 XOR를 배운다', () => {
    expect(learn(1, 4, 'circle', 0.1, 300)).toBeGreaterThan(0.95)
    expect(learn(1, 4, 'xor', 0.1, 300)).toBeGreaterThan(0.94)
  })
  it('두 층이면 소용돌이도 배운다', () => {
    expect(learn(2, 8, 'spiral', 0.1, 600)).toBeGreaterThan(0.9)
  })
  it('학습률이 너무 크면 배우지 못한다', () => {
    expect(learn(2, 8, 'circle', 10, 200)).toBeLessThan(0.8)
  })
  it('가중치를 고치는 방향이 손실을 줄인다', () => {
    const net = createNet(2, 3, 4)
    const points = makeData('xor')
    const before = evaluate(net, points).loss
    trainEpoch(net, points, 0.05)
    expect(evaluate(net, points).loss).toBeLessThan(before)
    expect(output(net, 0, 0)).toBeGreaterThan(0)
  })
})
