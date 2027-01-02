import { describe, expect, it } from 'vitest'
import { choices, emptyCells, isOver, pick, play, winner, type Board } from './minimax'

const board = (s: string): Board => [...s].map((c) => (c === '.' ? null : (c as 'X' | 'O')))

/** 사람(O)이 둘 수 있는 모든 수를 해 보고, AI(X)가 지는 판이 있는지 찾는다. */
function canLose(b: Board, depth: number, humanTurn: boolean): boolean {
  if (winner(b)) return winner(b)!.mark === 'O'
  if (isOver(b)) return false
  if (humanTurn) return emptyCells(b).some((i) => canLose(play(b, i, 'O'), depth, false))
  // 점수가 같은 수는 모두 따라가 본다
  const list = choices(b, 'X', depth)
  const top = Math.max(...list.map((c) => c.value))
  return list.filter((c) => c.value === top).some((c) => canLose(play(b, c.cell, 'X'), depth, true))
}

describe('틱택토 minimax', () => {
  it('이길 수 있으면 바로 이긴다', () => {
    expect(pick(choices(board('XX.OO....'), 'X', 1), 'X')).toBe(2)
  })
  it('한 수만 보면 상대의 줄을 못 막고, 두 수를 보면 막는다', () => {
    const b = board('OO..X....')
    expect(choices(b, 'X', 1).every((c) => c.value === 0)).toBe(true)
    expect(pick(choices(b, 'X', 2), 'X')).toBe(2)
  })
  it('끝까지 내다보면 누가 먼저 두어도 지지 않는다', () => {
    expect(canLose(board('.........'), 9, true)).toBe(false)
    expect(canLose(board('.........'), 9, false)).toBe(false)
  }, 120000)
  it('두 수만 내다보면 질 수 있다', () => {
    expect(canLose(board('.........'), 2, true)).toBe(true)
  })
})
