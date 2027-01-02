/** 틱택토와 minimax. X가 AI, O가 사람이다. 점수는 X 쪽에서 본 값이다. */

export type Mark = 'X' | 'O'
export type Board = (Mark | null)[]

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

export function winner(b: Board): { mark: Mark; line: number[] } | null {
  for (const line of LINES) {
    const [a, c, d] = line
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { mark: b[a]!, line }
  }
  return null
}

export const emptyCells = (b: Board) => b.flatMap((v, i) => (v ? [] : [i]))
export const isOver = (b: Board) => !!winner(b) || b.every(Boolean)
export const play = (b: Board, i: number, mark: Mark): Board => b.map((v, j) => (j === i ? mark : v))
const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')

/**
 * turn이 둘 차례인 판의 점수. depth는 앞으로 더 내다볼 수의 개수다.
 * X가 이기면 양수, O가 이기면 음수이고 빨리 끝날수록 크기가 크다. 내다본 끝까지 승부가 없으면 0.
 */
export function score(b: Board, turn: Mark, depth: number, ply = 1, count?: { n: number }): number {
  if (count) count.n++
  const won = winner(b)
  if (won) return (won.mark === 'X' ? 1 : -1) * (10 - ply)
  if (depth <= 0 || b.every(Boolean)) return 0
  const values = emptyCells(b).map((i) => score(play(b, i, turn), other(turn), depth - 1, ply + 1, count))
  return turn === 'X' ? Math.max(...values) : Math.min(...values)
}

export interface Choice { cell: number; value: number }

/** turn이 둘 수 있는 곳마다의 점수. depth는 지금 두는 수를 포함해서 내다보는 수의 개수다. */
export function choices(b: Board, turn: Mark, depth: number, ply = 1, count?: { n: number }): Choice[] {
  return emptyCells(b).map((cell) => ({ cell, value: score(play(b, cell, turn), other(turn), depth - 1, ply, count) }))
}

export function best(list: Choice[], turn: Mark): number {
  return turn === 'X' ? Math.max(...list.map((c) => c.value)) : Math.min(...list.map((c) => c.value))
}

/** 점수가 같은 곳이 여럿이면 rand로 하나를 고른다. */
export function pick(list: Choice[], turn: Mark, rand: () => number = Math.random): number {
  const top = best(list, turn)
  const same = list.filter((c) => c.value === top)
  return same[Math.floor(rand() * same.length)].cell
}
