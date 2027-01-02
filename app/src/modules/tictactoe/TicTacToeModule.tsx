import { useEffect, useState } from 'react'
import { ConceptNote } from '@/components/ConceptNote/ConceptNote'
import { ExperimentQuestion } from '@/components/ExperimentQuestion/ExperimentQuestion'
import { SimulationPanel } from '@/components/SimulationPanel/SimulationPanel'
import lab from '@/components/Lab/Lab.module.css'
import { best, choices, isOver, pick, play, winner, type Board, type Mark } from '@/simulations/tictactoe/minimax'
import { MiniBoard } from './MiniBoard'
import styles from './TicTacToeModule.module.css'

const DEPTHS = [1, 2, 4, 9]
const EMPTY: Board = Array(9).fill(null)
const CELL_NAME = ['왼쪽 위', '가운데 위', '오른쪽 위', '왼쪽 가운데', '정가운데', '오른쪽 가운데', '왼쪽 아래', '가운데 아래', '오른쪽 아래']

const depthLabel = (d: number) => (d === 9 ? '끝까지' : `${d}수`)
const other = (m: Mark): Mark => (m === 'X' ? 'O' : 'X')
const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`)

interface Look {
  board: Board
  depth: number
  list: { cell: number; value: number }[]
  chosen: number
  count: number
}

export function TicTacToeModule() {
  const [board, setBoard] = useState<Board>(EMPTY)
  const [depth, setDepth] = useState(1)
  const [turn, setTurn] = useState<Mark>('O')
  const [look, setLook] = useState<Look | null>(null)
  const [path, setPath] = useState<number[]>([])
  const [wonAt, setWonAt] = useState<number[]>([])

  const won = winner(board)
  const over = isOver(board)

  useEffect(() => {
    // AI가 마지막 칸을 채워 비긴 경우
    if (depth === 9 && over && !won) setWonAt((w) => (w.includes(9) ? w : [...w, 9]))
  }, [depth, over, won])

  useEffect(() => {
    if (turn !== 'X' || over) return
    const timer = window.setTimeout(() => {
      const count = { n: 0 }
      const list = choices(board, 'X', depth, 1, count)
      const chosen = pick(list, 'X')
      setLook({ board, depth, list, chosen, count: count.n })
      setPath([])
      setBoard(play(board, chosen, 'X'))
      setTurn('O')
    }, 450)
    return () => window.clearTimeout(timer)
  }, [turn, over, board, depth])

  const human = (i: number) => {
    if (turn !== 'O' || over || board[i]) return
    const next = play(board, i, 'O')
    setBoard(next)
    setTurn('X')
    if (winner(next)) setWonAt((w) => (w.includes(depth) ? w : [...w, depth]))
  }

  const restart = (first: Mark) => {
    setBoard(EMPTY)
    setTurn(first)
    setLook(null)
    setPath([])
  }

  const status = won
    ? won.mark === 'O' ? `이겼어요. ${depthLabel(depth)}만 보는 AI의 빈틈을 찾았네요.` : 'AI(X)가 한 줄을 만들었어요. 아래에서 AI가 무엇을 보고 두었는지 확인해 보세요.'
    : over ? '비겼어요.'
      : turn === 'X' ? 'AI가 앞을 내다보는 중이에요.'
        : look ? `AI는 ${CELL_NAME[look.chosen]}에 두었어요. 내 차례예요.`
          : '내가 O예요. 빈칸을 눌러 두세요.'

  // 나뭇가지: path를 따라 내려가며 한 층씩 후보를 만든다
  const levels: { mark: Mark; base: Board; list: { cell: number; value: number }[]; open?: number }[] = []
  if (look) {
    let base = look.board
    let mark: Mark = 'X'
    let list = look.list
    for (let level = 0; ; level++) {
      const open = path[level]
      levels.push({ mark, base, list, open })
      if (open === undefined || level + 1 >= look.depth) break
      base = play(base, open, mark)
      if (isOver(base)) break
      mark = other(mark)
      list = choices(base, mark, look.depth - level - 1, level + 2)
    }
  }

  return (
    <div>
      <div className={lab.lab}>
        <section className={`${lab.panel} ${styles.game}`}>
          <div className={styles.board}>
            {board.map((v, i) => (
              <button key={i} onClick={() => human(i)} aria-label={`${CELL_NAME[i]} ${v ?? '빈칸'}`}
                className={`${styles.cell} ${v === 'X' ? styles.x : v === 'O' ? styles.o : ''} ${won?.line.includes(i) ? styles.line : ''}`}>
                {v}
              </button>
            ))}
          </div>
          <div className={lab.row}>
            <button className={`${lab.btn} ${lab.primary}`} onClick={() => restart('O')}>내가 먼저 새 판</button>
            <button className={lab.btn} onClick={() => restart('X')}>AI가 먼저 새 판</button>
          </div>
        </section>

        <section className={`${lab.panel} ${styles.side}`}>
          <h2>AI가 내다보는 수</h2>
          <div className={lab.row}>
            {DEPTHS.map((d) => (
              <button key={d} className={lab.btn} aria-pressed={depth === d} onClick={() => { setDepth(d); restart('O') }}>{depthLabel(d)}</button>
            ))}
          </div>
          <p className={lab.note}>1수는 자기가 둘 곳만, 2수는 그다음 내가 둘 곳까지 봐요.</p>
          {look && (
            <p className={styles.count}>방금 AI가 살펴본 판 <strong>{look.count.toLocaleString()}</strong>개</p>
          )}
          <ul className={styles.tasks}>
            {DEPTHS.map((d) => (
              <li key={d} className={wonAt.includes(d) ? styles.done : undefined}>
                <span>{depthLabel(d)} 보는 AI{d === 9 ? '와 비기기' : ' 이기기'}</span>
                <strong>{wonAt.includes(d) ? '해냈어요' : '아직'}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <SimulationPanel explanation={status} />

      {levels.length > 0 && (
        <section className={`${lab.panel} ${styles.tree}`}>
          <h2>AI가 방금 본 나뭇가지</h2>
          <p className={lab.note}>점수가 +이면 AI에게 좋고 -이면 나에게 좋아요. 0은 내다본 데까지 승부가 안 난다는 뜻이에요. 판을 누르면 다음 수가 펼쳐져요.</p>
          {levels.map((lv, level) => {
            const top = best(lv.list, lv.mark)
            return (
              <div key={level}>
                <h3>{lv.mark === 'X' ? 'AI(X)가 둘 곳. 점수가 가장 높은 곳을 골라요.' : '내(O)가 둘 곳. AI는 내가 점수가 가장 낮은 곳에 둔다고 생각해요.'}</h3>
                <div className={styles.row}>
                  {lv.list.map((c) => (
                    <button key={c.cell} aria-pressed={lv.open === c.cell} className={`${styles.node} ${c.value === top ? styles.top : ''}`}
                      onClick={() => setPath([...path.slice(0, level), c.cell])}
                      aria-label={`${CELL_NAME[c.cell]} 점수 ${c.value}`}>
                      <MiniBoard board={play(lv.base, c.cell, lv.mark)} last={c.cell} />
                      <span>{signed(c.value)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </section>
      )}

      <ConceptNote title="AI는 어떻게 고를까요">
        <p>
          둘 수 있는 곳을 하나씩 가상으로 두어 보고, 그다음에 상대가 둘 곳도 모두 두어 봐요. 내 차례에는 가장 좋은 점수를,
          상대 차례에는 나에게 가장 나쁜 점수를 고르며 거슬러 올라와요. 이 방법을 minimax라고 해요.
        </p>
        <p>
          여기서는 AI가 이기면 10에서 걸린 수를 뺀 점수, 지면 그 값에 -를 붙인 점수를 줘요. 그래서 빨리 이기는 길과 늦게 지는 길을 골라요.
          사람이 정한 규칙대로 모두 따져 보는 방식이라 데이터로 학습하지 않아요.
        </p>
      </ConceptNote>

      <ConceptNote title="틀리는 경우" variant="limit">
        <ul>
          <li>1수만 보는 AI는 내가 두 칸을 이어 놓아도 막지 않아요.</li>
          <li>2수를 보면 바로 막지만, 두 곳을 한꺼번에 노리는 수는 미리 알지 못해요.</li>
          <li>끝까지 보면 지지 않아요. 바둑처럼 경우가 아주 많은 놀이는 끝까지 볼 수 없어서, 중간 판이 얼마나 좋은지 어림하는 방법이 따로 필요해요.</li>
        </ul>
      </ConceptNote>

      <ExperimentQuestion
        questions={[
          { text: '1수 AI를 이겨 보세요. 내가 두 칸을 이어도 AI가 막지 않는 까닭은 무엇일까요?' },
          { text: '2수 AI를 이겨 보세요.', hint: '한 번 두어서 두 줄이 한꺼번에 두 칸씩 되게 만들면 AI는 한 곳만 막을 수 있어요.' },
          { text: '끝까지 보는 AI와 비기는 방법을 찾아보세요.' },
          { text: '내가 아는 게임 가운데 이렇게 끝까지 따져 볼 수 있는 것과 없는 것을 하나씩 말해 보세요.' },
        ]}
      />
    </div>
  )
}
