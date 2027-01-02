import { choices, isOver, pick, play, type Board, type Mark } from '@/simulations/tictactoe/minimax'
import { BLUE, INK, RED, fit, type FigureFactory } from './types'

/* 빈칸마다 점수를 매기고 가장 좋은 곳에 두는 두 AI */
export const ticTacToeFigure: FigureFactory = () => {
  const start = (): Board => ['O', null, null, null, 'X', null, null, null, 'O']
  let board = start()
  let turn: Mark = 'X'
  let rest = 0
  let scores: { cell: number; value: number }[] = []
  let step = 0
  return {
    interval: 550,
    warmup: 1,
    tick() {
      if (isOver(board)) {
        if (++rest > 3) { board = start(); turn = 'X'; rest = 0 }
        return
      }
      if (step++ % 2 === 0) { scores = choices(board, turn, 2); return }
      board = play(board, pick(scores, turn), turn)
      turn = turn === 'X' ? 'O' : 'X'
      scores = []
    },
    draw(g, w, h) {
      const { cell, x, y } = fit(w, h, 3.2, 3.2)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.strokeStyle = INK
      g.lineWidth = 2
      for (let i = 1; i < 3; i++) {
        g.beginPath()
        g.moveTo(x + i * cell, y); g.lineTo(x + i * cell, y + cell * 3)
        g.moveTo(x, y + i * cell); g.lineTo(x + cell * 3, y + i * cell)
        g.stroke()
      }
      for (let i = 0; i < 9; i++) {
        const cx = x + ((i % 3) + 0.5) * cell
        const cy = y + (Math.floor(i / 3) + 0.5) * cell
        const s = scores.find((c) => c.cell === i)
        if (board[i]) {
          g.font = `700 ${cell * 0.7}px sans-serif`
          g.fillStyle = board[i] === 'X' ? RED : BLUE
          g.fillText(board[i]!, cx, cy)
        } else if (s) {
          g.font = `${cell * 0.3}px sans-serif`
          g.fillStyle = '#5b6578'
          g.fillText(s.value > 0 ? `+${s.value}` : `${s.value}`, cx, cy)
        }
      }
    },
  }
}
