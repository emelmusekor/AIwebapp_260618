import { useEffect, useMemo, useRef, useState } from 'react'
import { ConceptNote } from '@/components/ConceptNote/ConceptNote'
import { ExperimentQuestion } from '@/components/ExperimentQuestion/ExperimentQuestion'
import { SimulationPanel } from '@/components/SimulationPanel/SimulationPanel'
import lab from '@/components/Lab/Lab.module.css'
import { SIZE, PRESETS, PICTURES, applyFilter, calc, findsOnly, shiftsRight, windowAt, type Kernel, type Picture } from '@/simulations/filter/filter'
import { paintPicture } from './paint'
import styles from './FilterModule.module.css'

const SIDE = 360
const CELL = SIDE / SIZE

const TASKS = [
  { id: 'vertical', text: '세로 선에만 반응하는 필터 직접 만들기', check: (k: Kernel) => findsOnly(k, 'vertical') },
  { id: 'horizontal', text: '가로 선에만 반응하는 필터 직접 만들기', check: (k: Kernel) => findsOnly(k, 'horizontal') },
  { id: 'shift', text: '그림을 오른쪽으로 한 칸 옮기는 필터 만들기', check: shiftsRight },
]

export function FilterModule() {
  const [picture, setPicture] = useState<Picture>(() => PICTURES[0].make())
  const [pictureId, setPictureId] = useState('house')
  const [kernel, setKernel] = useState<Kernel>(PRESETS[3].kernel)
  const [preset, setPreset] = useState<string | null>('vertical')
  const [pos, setPos] = useState(SIZE * 7 + 5)
  const [playing, setPlaying] = useState(true)
  const [done, setDone] = useState<string[]>([])
  const inputRef = useRef<HTMLCanvasElement>(null)
  const outputRef = useRef<HTMLCanvasElement>(null)
  const pen = useRef<number | null>(null)

  const output = useMemo(() => applyFilter(picture, kernel), [picture, kernel])
  const x = pos % SIZE
  const y = Math.floor(pos / SIZE)
  const values = windowAt(picture, x, y)
  const result = calc(values, kernel)

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => { if (!document.hidden) setPos((p) => (p + 1) % (SIZE * SIZE)) }, 90)
    return () => window.clearInterval(timer)
  }, [playing])

  useEffect(() => {
    const a = inputRef.current?.getContext('2d')
    const b = outputRef.current?.getContext('2d')
    if (!a || !b) return
    paintPicture(a, picture, SIDE)
    paintPicture(b, output, SIDE)
    a.strokeStyle = '#d94f20'
    a.lineWidth = 3
    a.strokeRect((x - 1) * CELL, (y - 1) * CELL, CELL * 3, CELL * 3)
    b.strokeStyle = '#d94f20'
    b.lineWidth = 3
    b.strokeRect(x * CELL, y * CELL, CELL, CELL)
  }, [picture, output, x, y])

  const change = (next: Kernel, id: string | null) => {
    setKernel(next)
    setPreset(id)
    if (id) return // 단추로 고른 필터는 과제로 치지 않는다
    const solved = TASKS.filter((t) => t.check(next)).map((t) => t.id)
    setDone((d) => [...new Set([...d, ...solved])])
  }

  const cellAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const cx = Math.floor(((e.clientX - box.left) / box.width) * SIZE)
    const cy = Math.floor(((e.clientY - box.top) / box.height) * SIZE)
    return cx < 0 || cy < 0 || cx >= SIZE || cy >= SIZE ? null : cy * SIZE + cx
  }

  const draw = (i: number) => setPicture((p) => (p[i] === pen.current ? p : p.map((v, j) => (j === i ? pen.current! : v))))

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = cellAt(e)
    if (i === null) return
    setPlaying(false)
    setPos(i)
    if (pictureId !== 'blank') return
    e.currentTarget.setPointerCapture(e.pointerId)
    pen.current = picture[i] > 127 ? 20 : 255
    draw(i)
  }

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = cellAt(e)
    if (pen.current === null || i === null) return
    setPos(i)
    draw(i)
  }

  const tells = preset
    ? PRESETS.find((p) => p.id === preset)!.tells
    : result.weight === 0
      ? '내가 만든 필터예요. 숫자를 모두 더하면 0이라 평평한 곳은 검게 나와요.'
      : '내가 만든 필터예요. 결과 그림에서 무엇이 달라졌는지 보세요.'

  return (
    <div>
      <div className={lab.lab}>
        <section className={`${lab.panel} ${styles.picture}`}>
          <h2>원래 그림</h2>
          <canvas
            ref={inputRef} width={SIDE} height={SIDE} className={`${lab.canvas} ${styles.grid}`}
            onPointerDown={down} onPointerMove={move} onPointerUp={() => { pen.current = null }} onPointerCancel={() => { pen.current = null }}
            aria-label="원래 그림. 누르면 그 칸의 계산을 보여 줍니다."
          />
          <div className={lab.row}>
            {PICTURES.map((p) => (
              <button key={p.id} className={lab.btn} aria-pressed={pictureId === p.id} onClick={() => { setPictureId(p.id); setPicture(p.make()); setPlaying(p.id !== 'blank') }}>
                {p.label}
              </button>
            ))}
          </div>
        </section>

        <section className={`${lab.panel} ${styles.middle}`}>
          <h2>주황 창의 밝기 × 필터 숫자</h2>
          <div className={styles.kernel}>
            {kernel.map((v, i) => (
              <div key={i} className={styles.weight}>
                <button aria-label={`${i + 1}번 칸 늘리기`} disabled={v >= 8} onClick={() => change(kernel.map((k, j) => (j === i ? k + 1 : k)), null)}>+</button>
                <span className={styles.term}>
                  <span className={styles.swatch} style={{ background: `rgb(${values[i]},${values[i]},${values[i]})`, color: values[i] > 127 ? '#15213b' : '#fff' }}>{values[i]}</span>
                  ×<strong>{v}</strong>
                </span>
                <button aria-label={`${i + 1}번 칸 줄이기`} disabled={v <= -8} onClick={() => change(kernel.map((k, j) => (j === i ? k - 1 : k)), null)}>−</button>
              </div>
            ))}
          </div>
          <p className={styles.total}>
            더하면 <strong>{result.sum}</strong>
            {result.divisor > 1 && <>, {result.divisor}로 나누면 <strong>{Math.round(result.sum / result.divisor)}</strong></>}
            . 결과 칸 밝기 <strong>{result.value}</strong>
          </p>
          <div className={lab.row}>
            {PRESETS.map((p) => (
              <button key={p.id} className={lab.btn} aria-pressed={preset === p.id} onClick={() => change(p.kernel, p.id)}>{p.label}</button>
            ))}
            <button className={lab.btn} onClick={() => change(Array(9).fill(0), null)}>모두 0</button>
          </div>
        </section>

        <section className={`${lab.panel} ${styles.picture}`}>
          <h2>필터를 지난 그림</h2>
          <canvas ref={outputRef} width={SIDE} height={SIDE} className={lab.canvas} aria-label="필터를 지난 그림" />
          <div className={lab.row}>
            <button className={`${lab.btn} ${lab.primary}`} onClick={() => setPlaying(!playing)}>{playing ? '창 멈추기' : '창 움직이기'}</button>
            <button className={lab.btn} onClick={() => { setPlaying(false); setPos((pos + 1) % (SIZE * SIZE)) }}>한 칸</button>
          </div>
        </section>
      </div>

      <SimulationPanel explanation={tells} />

      <ul className={styles.tasks}>
        {TASKS.map((t) => (
          <li key={t.id} className={done.includes(t.id) ? styles.done : undefined}>
            <span>{t.text}</span><strong>{done.includes(t.id) ? '해냈어요' : '아직'}</strong>
          </li>
        ))}
      </ul>

      <ConceptNote title="왜 윤곽이 보일까요">
        <p>
          컴퓨터에게 흑백 그림은 밝기 숫자를 늘어놓은 표예요. 필터는 3×3 칸의 밝기에 숫자를 하나씩 곱해 더하고,
          한 칸씩 옮겨 가며 같은 계산을 되풀이해요. 왼쪽에 -1, 오른쪽에 1을 두면 양쪽 밝기가 같은 곳은 0이 되고,
          다른 곳만 큰 값이 나와요.
        </p>
        <p>
          더한 값이 0보다 작거나 255보다 크면 0부터 255 사이로 맞춰요. 필터 숫자의 합이 0보다 크면 합으로 나누고,
          합이 0이면 음수도 크기만 밝기로 써요.
        </p>
        <p>
          사진을 알아보는 합성곱 신경망(CNN)은 이런 필터를 여러 겹 써요. 필터의 숫자는 사람이 정하지 않고 많은 그림으로 학습해서 찾아요.
        </p>
      </ConceptNote>

      <ConceptNote title="틀리는 경우" variant="limit">
        <ul>
          <li>밝기가 비슷한 두 물체 사이의 경계는 윤곽 필터에 거의 안 보여요.</li>
          <li>점 하나 같은 잡티도 윤곽으로 잡혀요.</li>
          <li>3×3 창은 아주 좁은 곳만 봐서, 필터 하나로는 그것이 집인지 알 수 없어요.</li>
        </ul>
      </ConceptNote>

      <ExperimentQuestion
        questions={[
          { text: '세로 윤곽 필터로 집을 보면 어느 선이 보이고 어느 선이 사라지나요?' },
          { text: '[빈 칸에 그리기]에서 가로줄과 세로줄을 하나씩 그리고 두 윤곽 필터를 비교해 보세요.' },
          { text: '[흐리게]를 누르면 가장자리의 밝기가 어떻게 바뀌는지 계산 칸에서 확인해 보세요.', hint: '원래 그림에서 경계 칸을 눌러 보세요.' },
          { text: '휴대전화 카메라나 사진 앱에서 이런 계산이 쓰일 만한 기능을 찾아보세요.' },
        ]}
      />
    </div>
  )
}
