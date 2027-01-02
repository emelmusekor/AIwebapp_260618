import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ConceptNote } from '@/components/ConceptNote/ConceptNote'
import { ExperimentQuestion } from '@/components/ExperimentQuestion/ExperimentQuestion'
import { SimulationPanel } from '@/components/SimulationPanel/SimulationPanel'
import lab from '@/components/Lab/Lab.module.css'
import { preprocess, type Stroke } from '@/simulations/digit/preprocess'
import { loadModel, predict, HIDDEN, TEST_CORRECT, TEST_TOTAL, type DigitModel } from '@/simulations/digit/network'
import { DIGIT_SAMPLES } from '@/simulations/digit/samples'
import styles from './DigitModule.module.css'

/* 숫자 뒤에 붙는 말 (영·삼·육·일·칠·팔은 받침이 있다) */
const saidAs = (d: number) => `${d}${'013678'.includes(String(d)) ? '이라고' : '라고'}`
const readAs = (d: number) => `${d}${'036'.includes(String(d)) ? '으로' : '로'}`

const PAD = 360
const SCORE_KEY = 'ailab-digit-tries'
const DEMO: Stroke[] = DIGIT_SAMPLES[3][0].map((s) => s.map(([x, y]) => [x * 2.8 + 40, y * 2.8 + 40]))

interface Try {
  truth: string
  guess: number
  pixels: number[]
}

function loadTries(): Try[] {
  try {
    return JSON.parse(localStorage.getItem(SCORE_KEY) ?? '[]')
  } catch {
    return []
  }
}

/** 28×28 값을 색으로 칠한다 */
function paint28(canvas: HTMLCanvasElement | null, value: (i: number) => [number, number, number]) {
  const g = canvas?.getContext('2d')
  if (!g) return
  const img = g.createImageData(28, 28)
  for (let i = 0; i < 784; i++) img.data.set([...value(i), 255], i * 4)
  g.putImageData(img, 0, 0)
}

export function DigitModule() {
  const [model, setModel] = useState<DigitModel | null>(null)
  const [failed, setFailed] = useState(false)
  const [strokes, setStrokes] = useState<Stroke[]>(DEMO)
  const [isDemo, setDemo] = useState(true)
  const [picked, setPicked] = useState<number | null>(null)
  const [tries, setTries] = useState<Try[]>(loadTries)
  const [judged, setJudged] = useState(false)
  const drawing = useRef(false)
  const padRef = useRef<HTMLCanvasElement>(null)
  const seenRef = useRef<HTMLCanvasElement>(null)
  const neuronRef = useRef<HTMLCanvasElement>(null)

  const load = useCallback(() => {
    setFailed(false)
    loadModel().then(setModel, () => setFailed(true))
  }, [])
  useEffect(load, [load])

  const pixels = useMemo(() => preprocess(strokes), [strokes])
  const result = useMemo(() => (model && pixels ? predict(model, pixels) : null), [model, pixels])
  const guess = result ? result.probs.indexOf(Math.max(...result.probs)) : null

  /* 답에 가장 많이 힘을 보탠 숨은 뉴런 */
  const helpers = useMemo(() => {
    if (!model || !result || guess === null) return []
    return Array.from({ length: HIDDEN }, (_, j) => ({ j, push: result.hidden[j] * model.w2[j * 10 + guess] }))
      .sort((a, b) => b.push - a.push)
      .slice(0, 3)
      .map((h) => h.j)
  }, [model, result, guess])
  const neuron = picked ?? helpers[0] ?? null
  const strongest = result ? Math.max(...result.hidden, 1e-6) : 1

  useEffect(() => {
    const g = padRef.current?.getContext('2d')
    if (!g) return
    g.clearRect(0, 0, PAD, PAD)
    g.strokeStyle = isDemo ? '#9aa6bd' : '#15213b'
    g.lineWidth = 22
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const s of strokes) {
      g.beginPath()
      s.forEach(([x, y]) => g.lineTo(x, y))
      if (s.length === 1) g.lineTo(s[0][0] + 0.1, s[0][1])
      g.stroke()
    }
  }, [strokes, isDemo])

  useEffect(() => {
    paint28(seenRef.current, (i) => {
      const v = 255 - Math.round((pixels?.[i] ?? 0) * 255)
      return [v, v, v]
    })
  }, [pixels])

  useEffect(() => {
    if (!model || neuron === null) return
    let max = 1
    for (let i = 0; i < 784; i++) max = Math.max(max, Math.abs(model.w1[i * HIDDEN + neuron]))
    paint28(neuronRef.current, (i) => {
      const w = model.w1[i * HIDDEN + neuron] / max
      const fade = Math.round(255 * (1 - Math.min(1, Math.abs(w) * 1.6)))
      return w > 0 ? [fade, fade, 255] : [255, fade, fade]
    })
  }, [model, neuron])

  const point = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * PAD, ((e.clientY - r.top) / r.height) * PAD]
  }
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drawing.current = true
    const p = point(e)
    setStrokes((prev) => [...(isDemo ? [] : prev), [p]])
    setDemo(false)
    setJudged(false)
    setPicked(null)
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const p = point(e)
    setStrokes((prev) => [...prev.slice(0, -1), [...prev[prev.length - 1], p]])
  }
  const up = () => { drawing.current = false }

  const clear = () => {
    setStrokes([])
    setDemo(false)
    setPicked(null)
    setJudged(false)
  }
  const saveTries = (next: Try[]) => {
    setTries(next)
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(next)) } catch { /* 저장이 막힌 브라우저 */ }
  }
  const judge = (truth: string) => {
    if (guess === null || !pixels) return
    saveTries([{ truth, guess, pixels: Array.from(pixels, (v) => Math.round(v * 9)) }, ...tries].slice(0, 12))
    setJudged(true)
  }
  const fooled = tries.filter((t) => t.truth !== String(t.guess)).length

  const sorted = result ? [...result.probs].sort((a, b) => b - a) : []
  const status = failed
    ? '신경망 파일을 받지 못했어요. 인터넷을 확인하고 다시 불러와 주세요.'
    : !model
      ? '신경망을 불러오고 있어요.'
      : !result
        ? '네모 칸에 0부터 9까지 아무 숫자나 손가락이나 마우스로 써 보세요.'
        : isDemo
          ? `미리 써 둔 숫자를 ${readAs(guess!)} 읽었어요. 네모 칸에 직접 써 보세요.`
          : sorted[0] < 0.6
            ? `${saidAs(guess!)} 답했지만 확률이 ${Math.round(sorted[0] * 100)}%라서 많이 헷갈려하고 있어요.`
            : `신경망은 ${Math.round(sorted[0] * 100)}% 확률로 ${saidAs(guess!)} 답했어요.`

  return (
    <div>
      <div className={lab.lab}>
        <section className={`${lab.panel} ${styles.padPanel}`}>
          <canvas
            ref={padRef}
            width={PAD}
            height={PAD}
            className={`${lab.canvas} ${styles.pad}`}
            aria-label="숫자를 쓰는 칸"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
          <div className={lab.row}>
            <button className={`${lab.btn} ${lab.primary}`} onClick={clear}>지우고 새로 쓰기</button>
            <button className={lab.btn} onClick={() => setStrokes((s) => s.slice(0, -1))} disabled={isDemo || !strokes.length}>한 획 지우기</button>
            {failed && <button className={lab.btn} onClick={load}>다시 불러오기</button>}
          </div>
        </section>

        <section className={`${lab.panel} ${styles.probPanel}`}>
          <h2>신경망의 답</h2>
          <ol className={styles.bars}>
            {Array.from({ length: 10 }, (_, d) => {
              const p = result?.probs[d] ?? 0
              return (
                <li key={d} className={d === guess ? styles.top : undefined}>
                  <span>{d}</span>
                  <i><b style={{ width: `${p * 100}%` }} /></i>
                  <em>{result ? `${Math.round(p * 100)}%` : ''}</em>
                </li>
              )
            })}
          </ol>
        </section>

        <section className={`${lab.panel} ${styles.seenPanel}`}>
          <div className={styles.views}>
            <figure>
              <canvas ref={seenRef} width={28} height={28} className={styles.pixels} />
              <figcaption>신경망이 받은 28×28 그림</figcaption>
            </figure>
            <figure>
              <canvas ref={neuronRef} width={28} height={28} className={styles.pixels} />
              <figcaption>{neuron === null ? '뉴런이 찾는 모양' : `${neuron + 1}번 뉴런이 찾는 모양`}</figcaption>
            </figure>
          </div>
          <h2>숨은 뉴런 {HIDDEN}개의 반응</h2>
          <div className={styles.hidden}>
            {Array.from({ length: HIDDEN }, (_, j) => (
              <button
                key={j}
                className={`${styles.cell} ${j === neuron ? styles.chosen : ''}`}
                style={{ background: `rgba(35, 73, 201, ${result ? result.hidden[j] / strongest : 0})` }}
                onClick={() => setPicked(j)}
                aria-label={`${j + 1}번 뉴런`}
              />
            ))}
          </div>
          <p className={lab.note}>
            진할수록 세게 반응한 뉴런이에요. 칸을 누르면 그 뉴런이 찾는 모양이 나와요. 파란 곳에 획이 있으면 반응이 커지고, 빨간 곳에 있으면 작아져요.
          </p>
        </section>
      </div>

      <SimulationPanel explanation={status} />

      <section className={`${lab.panel} ${styles.game}`}>
        <h2>신경망을 속여 보세요</h2>
        <p>사람은 알아보는데 신경망이 틀리게 쓰면 성공이에요. 새로 쓴 다음, 내가 쓴 것을 눌러 주세요.</p>
        <div className={lab.row}>
          <span className={lab.rowLabel}>내가 쓴 것</span>
          {[...'0123456789'].map((d) => (
            <button key={d} className={lab.btn} onClick={() => judge(d)} disabled={isDemo || judged || !result}>{d}</button>
          ))}
          <button className={lab.btn} onClick={() => judge('그림')} disabled={isDemo || judged || !result}>숫자가 아닌 그림</button>
        </div>
        {tries.length > 0 && (
          <>
            <p className={styles.score}>
              {tries.length}번 가운데 {fooled}번 속였어요.
              <button className={lab.btn} onClick={() => saveTries([])}>기록 지우기</button>
            </p>
            <ul className={styles.tries}>
              {tries.map((t, i) => (
                <li key={i} className={t.truth === String(t.guess) ? undefined : styles.wrong}>
                  <Thumb pixels={t.pixels} />
                  <span>{t.truth === '그림' ? '그림' : `쓴 것 ${t.truth}`}</span>
                  <strong>답 {t.guess}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <ConceptNote title="왜 이렇게 답할까요">
        <p>
          신경망은 그림을 784개의 밝기 숫자로 받아요. 숨은 뉴런 {HIDDEN}개가 저마다 정해진 곳의 밝기를 더하고 빼서 반응하고,
          출력 10개가 그 반응을 다시 더해 숫자마다 점수를 만들어요. 점수를 모두 합해 100%가 되게 바꾼 것이 위의 확률이에요.
        </p>
        <p>
          어느 곳을 더하고 뺄지는 사람이 정하지 않았어요. 사람들이 손으로 쓴 숫자 그림 6만 장(MNIST)을 보여 주며,
          틀릴 때마다 조금씩 고친 값이에요. 처음 보는 시험 그림 {TEST_TOTAL.toLocaleString()}장 가운데 {TEST_CORRECT.toLocaleString()}장을 맞혔어요.
        </p>
        <p>
          쓴 그림은 그대로 넣지 않고, 글자만 잘라 20칸 크기로 줄인 뒤 무게 중심을 가운데로 옮겨요. 배울 때 본 그림이 그렇게 생겼기 때문이에요.
          굵기도 비슷하게 맞춰요.
        </p>
      </ConceptNote>

      <ConceptNote title="틀리는 경우" variant="limit">
        <ul>
          <li>답은 언제나 0부터 9 가운데 하나예요. 하트나 얼굴을 그려도 숫자라고 답하고, 확률이 높게 나올 때도 있어요.</li>
          <li>많이 기울이거나 눕혀 쓰면 잘 틀려요. 그렇게 쓴 숫자는 배울 때 거의 보지 못했어요.</li>
          <li>머리의 삐침을 길게 그은 1은 7로 읽기도 해요.</li>
          <li>MNIST는 주로 미국 사람이 쓴 숫자예요. 나라와 사람마다 7, 1, 4를 쓰는 버릇이 달라서 헷갈릴 수 있어요.</li>
          <li>무게 중심과 크기를 맞추기 때문에, 작은 점 하나만 찍어도 칸 가득한 무언가로 받아요.</li>
        </ul>
      </ConceptNote>

      <ExperimentQuestion
        questions={[
          { text: '7을 쓰고 가운데에 가로줄을 더해 보세요. 확률이 어떻게 바뀌나요?', hint: '가로줄이 생기면 배울 때 본 7과 달라질 수 있어요.' },
          { text: '3을 조금씩 닫아서 8에 가깝게 만들어 보세요. 어느 순간 답이 바뀌나요?', hint: '한 획을 덧그릴 때마다 막대를 보세요.' },
          { text: '하트를 그리면 뭐라고 답하나요? 모르겠다는 답을 하려면 신경망에 무엇이 더 있어야 할까요?' },
          { text: '우편 번호나 수표의 숫자를 읽는 기계가 틀리면 어떤 일이 생길까요? 사람이 다시 확인해야 하는 곳은 어디일까요?' },
        ]}
      />
    </div>
  )
}

function Thumb({ pixels }: { pixels: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    paint28(ref.current, (i) => {
      const v = 255 - Math.round((pixels[i] / 9) * 255)
      return [v, v, v]
    })
  }, [pixels])
  return <canvas ref={ref} width={28} height={28} className={styles.thumb} />
}
