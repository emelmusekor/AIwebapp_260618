import type { Board } from '@/simulations/tictactoe/minimax'

export function MiniBoard({ board, last }: { board: Board; last: number }) {
  return (
    <svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true">
      <rect x={(last % 3) * 20} y={Math.floor(last / 3) * 20} width="20" height="20" fill="#ffe9a8" />
      <path d="M20 2V58M40 2V58M2 20H58M2 40H58" stroke="#8b97ad" strokeWidth="1" />
      {board.map((v, i) => {
        const x = (i % 3) * 20 + 10
        const y = Math.floor(i / 3) * 20 + 10
        if (v === 'O') return <circle key={i} cx={x} cy={y} r="6" fill="none" stroke="#2349c9" strokeWidth="2.5" />
        if (v === 'X') return <path key={i} d={`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`} stroke="#d94f20" strokeWidth="2.5" />
        return null
      })}
    </svg>
  )
}
