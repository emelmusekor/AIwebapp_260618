import { describe, expect, it } from 'vitest'
import { initPathfinding, bfsStep } from './pathfinding/index'
import { initKMeans, kmeansStep, generatePresetPoints } from './kmeans/algorithm'
import { loadPreset, trainNSteps } from './perceptron/perceptron'

describe('기존 실험의 계산', () => {
  it('너비 우선 탐색은 빈 격자에서 가장 짧은 길을 찾는다', () => {
    let s = initPathfinding({ rows: 5, cols: 5, start: { row: 0, col: 0 }, goal: { row: 4, col: 4 }, walls: [], algorithm: 'bfs' })
    while (!s.done) s = bfsStep(s)
    expect(s.found).toBe(true)
    expect(s.path.length).toBe(9)
  })
  it('K-Means는 정해진 반복 안에 멈춘다', () => {
    let s = initKMeans({ k: 3, points: generatePresetPoints(), maxIterations: 100, seed: 42 })
    for (let i = 0; i < 50 && !s.converged; i++) s = kmeansStep(s)
    expect(s.converged).toBe(true)
  })
  it('퍼셉트론은 직선으로 나뉘는 점은 모두 맞히고 XOR은 못 맞힌다', () => {
    expect(trainNSteps(loadPreset('linear', 2), 500).accuracy).toBe(1)
    expect(trainNSteps(loadPreset('xor', 2), 500).accuracy).toBeLessThan(0.8)
  })
})
