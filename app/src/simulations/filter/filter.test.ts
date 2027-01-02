import { describe, expect, it } from 'vitest'
import { SIZE, PRESETS, PICTURES, applyFilter, calc, findsOnly, shiftsRight, windowAt } from './filter'

const kernel = (id: string) => PRESETS.find((p) => p.id === id)!.kernel
const house = PICTURES[0].make()

describe('3×3 필터', () => {
  it('가운데만 1이면 그림이 그대로다', () => {
    expect(applyFilter(house, kernel('same'))).toEqual(house)
  })
  it('곱해서 더한 값을 계산한다', () => {
    expect(calc([1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 1, 1, 1, 1, 1, 1, 1, 1])).toMatchObject({ sum: 45, divisor: 9, value: 5 })
    expect(calc([0, 0, 200, 0, 0, 200, 0, 0, 200], kernel('vertical')).value).toBe(255)
  })
  it('세로 윤곽 필터는 세로 선만, 가로 윤곽 필터는 가로 선만 찾는다', () => {
    expect(findsOnly(kernel('vertical'), 'vertical')).toBe(true)
    expect(findsOnly(kernel('horizontal'), 'horizontal')).toBe(true)
    expect(findsOnly(kernel('vertical'), 'horizontal')).toBe(false)
    expect(findsOnly(kernel('edge'), 'vertical')).toBe(false)
    expect(findsOnly(kernel('same'), 'vertical')).toBe(false)
  })
  it('왼쪽 칸만 1이면 그림이 오른쪽으로 한 칸 간다', () => {
    const k = [0, 0, 0, 1, 0, 0, 0, 0, 0]
    expect(shiftsRight(k)).toBe(true)
    const moved = applyFilter(house, k)
    expect(moved[12 * SIZE + 9]).toBe(house[12 * SIZE + 8])
  })
  it('가장자리 밖은 가장 가까운 칸을 쓴다', () => {
    expect(windowAt(house, 0, 0)[0]).toBe(house[0])
  })
})
