import { useCallback, useEffect, useRef, useState } from 'react'
import { ConceptNote } from '@/components/ConceptNote/ConceptNote'
import { ExperimentQuestion } from '@/components/ExperimentQuestion/ExperimentQuestion'
import { SimulationPanel } from '@/components/SimulationPanel/SimulationPanel'
import lab from '@/components/Lab/Lab.module.css'
import { createNet, trainEpoch, evaluate, makeData, type DataName, type Net, type Sample } from '@/simulations/mlp/mlp'
import { paintField, paintPoints, paintNeuron } from './paint'
import styles from './MlpModule.module.css'

const DATA_LABEL: Record<DataName, string> = { circle: '동그라미', xor: 'XOR', spiral: '소용돌이' }
const RATES = [0.001, 0.01, 0.1, 1, 10]
const SIZE = 400
const LIMIT = 2000

const TASKS = [
  { id: 'circle', text: '동그라미를 95% 넘게 맞히기', data: 'circle', goal: 0.95 },
  { id: 'xor', text: 'XOR를 95% 넘게 맞히기', data: 'xor', goal: 0.95 },
  { id: 'spiral', text: '소용돌이를 90% 넘게 맞히기', data: 'spiral', goal: 0.9 },
] as const

interface Run {
  net: Net
  data: Sample[]
  history: number[]
  epoch: number
}

export function MlpModule() {
  const [name, setName] = useState<DataName>('circle')
  const [layers, setLayers] = useState(1)
  const [width, setWidth] = useState(4)
  const [rate, setRate] = useState(0.1)
  const [running, setRunning] = useState(false)
  const [brush, setBrush] = useState<0 | 1>(1)
  const [seed, setSeed] = useState(1)
  const [done, setDone] = useState<string[]>([])
  const [, setFrame] = useState(0)
  const [first] = useState<Run>(() => ({ net: createNet(1, 4, 1), data: makeData('circle'), history: [], epoch: 0 }))
  const run = useRef(first)
  const fieldRef = useRef<HTMLCanvasElement>(null)
  const lossRef = useRef<HTMLCanvasElement>(null)
  const neuronRefs = useRef<Map<string, HTMLCanvasElement>>(new Map())

  const paint = useCallback(() => {
    const { net, data, history } = run.current
    const g = fieldRef.current?.getContext('2d')
    if (g) {
      paintField(g, net, SIZE)
      paintPoints(g, data, SIZE, 6)
    }
    neuronRefs.current.forEach((canvas, key) => {
      const [l, j] = key.split('-').map(Number)
      paintNeuron(canvas, net, l, j)
    })
    const c = lossRef.current?.getContext('2d')
    if (c) {
      c.clearRect(0, 0, 400, 100)
      const top = Math.max(0.8, ...history)
      c.strokeStyle = '#2349c9'
      c.lineWidth = 2.5
      c.beginPath()
      history.forEach((v, i) => c.lineTo((i / Math.max(60, history.length - 1)) * 400, 96 - (v / top) * 92))
      c.stroke()
    }
  }, [])

  const reset = useCallback((next: { name?: DataName; layers?: number; width?: number; seed?: number; data?: Sample[] }) => {
    const n = next.name ?? name
    run.current = {
      net: createNet(next.layers ?? layers, next.width ?? width, next.seed ?? seed),
      data: next.data ?? (next.name ? makeData(n) : run.current.data),
      history: [],
      epoch: 0,
    }
    setFrame((f) => f + 1)
  }, [name, layers, width, seed])

  const train = useCallback((epochs: number) => {
    const r = run.current
    if (!r.data.length) return
    for (let i = 0; i < epochs; i++) {
      trainEpoch(r.net, r.data, rate)
      r.epoch++
    }
    const { accuracy, loss } = evaluate(r.net, r.data)
    r.history.push(loss)
    if (r.history.length > 400) r.history = r.history.filter((_, i) => i % 2 === 0)
    for (const t of TASKS) {
      // 과제는 손대지 않은 원래 점으로 이뤘을 때만 표시한다
      if (t.data === name && accuracy >= t.goal && r.data.length === 160) setDone((d) => (d.includes(t.id) ? d : [...d, t.id]))
    }
    if (r.epoch >= LIMIT) setRunning(false)
    setFrame((f) => f + 1)
  }, [rate, name])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => { if (!document.hidden) train(3) }, 60)
    return () => window.clearInterval(timer)
  }, [running, train])

  useEffect(paint)

  const addPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 2 - 1
    const y = ((e.clientY - box.top) / box.height) * 2 - 1
    run.current.data = [...run.current.data, { x, y, label: brush }]
    setFrame((f) => f + 1)
  }

  const { net, data, history, epoch } = run.current
  const { accuracy, loss } = evaluate(net, data)

  const recent = history.slice(-40)
  const jumps = recent.filter((v, i) => i > 0 && v > recent[i - 1] + 0.03).length
  const status = !data.length
    ? '점이 없어요. 두 색 점을 찍어 주세요.'
    : epoch === 0
      ? '배우기 전이에요. 배경색이 신경망의 지금 생각이에요. [배우기 시작]을 눌러 보세요.'
      : jumps >= 5
        ? '틀린 정도가 오르락내리락해요. 학습률이 너무 커서 한 번에 너무 많이 고치고 있어요.'
        : accuracy >= 0.95
          ? '거의 다 맞혀요. 경계 모양이 점의 모양을 닮았는지 보세요.'
          : epoch >= 150 && history.length > 30 && history[history.length - 30] - loss < 0.01
            ? layers === 0
              ? '더 배워도 그대로예요. 은닉층이 없으면 경계는 곧은 선 하나뿐이에요.'
              : '거의 늘지 않아요. 학습률을 바꾸거나 뉴런을 늘려 보세요.'
            : rate <= 0.001 && epoch > 60
              ? '아주 조금씩만 고치고 있어요. 학습률이 너무 작으면 한참 걸려요.'
              : epoch >= LIMIT ? `${LIMIT}번을 채워서 멈췄어요.` : '틀린 점이 줄어드는 쪽으로 가중치를 조금씩 고치고 있어요.'

  return (
    <div>
      <div className={lab.lab}>
        <section className={`${lab.panel} ${styles.controls}`}>
          <div className={lab.row}>
            <span className={lab.rowLabel}>점 모양</span>
            {(Object.keys(DATA_LABEL) as DataName[]).map((d) => (
              <button key={d} className={lab.btn} aria-pressed={name === d} onClick={() => { setName(d); setRunning(false); reset({ name: d }) }}>
                {DATA_LABEL[d]}
              </button>
            ))}
          </div>
          <div className={lab.row}>
            <span className={lab.rowLabel}>은닉층</span>
            {[0, 1, 2, 3].map((n) => (
              <button key={n} className={lab.btn} aria-pressed={layers === n} onClick={() => { setLayers(n); reset({ layers: n }) }}>{n}</button>
            ))}
          </div>
          <div className={lab.row}>
            <span className={lab.rowLabel}>층마다 뉴런</span>
            <button className={lab.btn} aria-label="뉴런 줄이기" disabled={width <= 1 || !layers} onClick={() => { setWidth(width - 1); reset({ width: width - 1 }) }}>−</button>
            <strong className={styles.number}>{layers ? width : 0}</strong>
            <button className={lab.btn} aria-label="뉴런 늘리기" disabled={width >= 8 || !layers} onClick={() => { setWidth(width + 1); reset({ width: width + 1 }) }}>+</button>
          </div>
          <div className={lab.row}>
            <span className={lab.rowLabel}>학습률</span>
            {RATES.map((r) => (
              <button key={r} className={lab.btn} aria-pressed={rate === r} onClick={() => setRate(r)}>{r}</button>
            ))}
          </div>
          <div className={`${lab.row} ${styles.go}`}>
            <button className={`${lab.btn} ${lab.primary}`} onClick={() => setRunning(!running)} disabled={!data.length || (!running && epoch >= LIMIT)}>
              {running ? '멈추기' : '배우기 시작'}
            </button>
            <button className={lab.btn} onClick={() => train(1)} disabled={running || !data.length}>한 번만</button>
            <button className={lab.btn} onClick={() => { setRunning(false); setSeed(seed + 1); reset({ seed: seed + 1 }) }}>처음부터</button>
          </div>
        </section>

        <section className={`${lab.panel} ${styles.field}`}>
          <canvas ref={fieldRef} width={SIZE} height={SIZE} className={`${lab.canvas} ${styles.square}`} onPointerDown={addPoint} aria-label="점과 경계. 누르면 점이 생깁니다." />
          <div className={lab.row}>
            <span className={lab.rowLabel}>점 찍기</span>
            <button className={lab.btn} aria-pressed={brush === 0} onClick={() => setBrush(0)}>파랑</button>
            <button className={lab.btn} aria-pressed={brush === 1} onClick={() => setBrush(1)}>주황</button>
            <button className={lab.btn} onClick={() => { setRunning(false); reset({ data: [] }) }}>점 비우기</button>
          </div>
        </section>

        <section className={`${lab.panel} ${styles.side}`}>
          <dl className={styles.stats}>
            <div><dt>배운 횟수</dt><dd>{epoch}</dd></div>
            <div><dt>맞힌 비율</dt><dd>{Math.floor(accuracy * 100)}%</dd></div>
            <div><dt>틀린 정도(손실)</dt><dd>{loss.toFixed(2)}</dd></div>
          </dl>
          <canvas ref={lossRef} width={400} height={100} className={`${lab.canvas} ${styles.loss}`} aria-label="손실이 바뀐 그래프" />
          <h2>은닉 뉴런이 각자 만든 선</h2>
          {layers === 0 && <p className={lab.note}>은닉층이 없어서 입력 x, y가 바로 답으로 가요.</p>}
          <div className={styles.neurons}>
            {Array.from({ length: layers }, (_, l) => (
              <div key={l} className={styles.layer} aria-label={`${l + 1}번째 은닉층`}>
                {Array.from({ length: width }, (_, j) => {
                  const key = `${l}-${j}`
                  return (
                    <canvas key={key} width={20} height={20} className={styles.neuron}
                      ref={(el) => {
                        if (el) neuronRefs.current.set(key, el)
                        else neuronRefs.current.delete(key)
                      }}
                    />
                  )
                })}
              </div>
            ))}
          </div>
          {layers > 0 && <p className={lab.note}>왼쪽 줄이 첫째 층이에요. 첫째 층은 곧은 선만 만들고, 다음 층은 그 선들을 섞어 더 구부러진 모양을 만들어요.</p>}
        </section>
      </div>

      <SimulationPanel explanation={status} />

      <ul className={styles.tasks}>
        {TASKS.map((t) => (
          <li key={t.id} className={done.includes(t.id) ? styles.done : undefined}>
            <span>{t.text}</span><strong>{done.includes(t.id) ? '해냈어요' : '아직'}</strong>
          </li>
        ))}
      </ul>

      <ConceptNote title="왜 경계가 구부러질까요">
        <p>
          뉴런 하나는 입력에 가중치를 곱해 더한 뒤, 그 값을 -1과 1 사이로 눌러요. 혼자서는 곧은 선 하나로 두 쪽을 나눠요.
          뉴런 여러 개의 결과를 다음 층이 다시 더하면 선이 꺾이고 둥글어져요.
        </p>
        <p>
          배울 때는 점 10개씩 보고 답이 얼마나 틀렸는지 잰 다음, 틀린 정도가 줄어드는 방향으로 가중치를 고쳐요.
          학습률은 한 번에 고치는 크기예요. 이렇게 뒤에서부터 층마다 고칠 양을 계산하는 방법을 역전파라고 해요.
        </p>
      </ConceptNote>

      <ConceptNote title="틀리는 경우" variant="limit">
        <ul>
          <li>학습률이 너무 작으면 거의 움직이지 않고, 너무 크면 이리저리 튀거나 한쪽 색으로 뒤덮여요.</li>
          <li>은닉층이나 뉴런이 모자라면 아무리 오래 배워도 모양을 못 따라가요.</li>
          <li>점을 몇 개만 잘못 찍어 놓고 오래 배우면 그 점까지 맞히려고 경계가 이상하게 튀어나와요. 이것을 과적합이라고 해요.</li>
          <li>처음 가중치를 아무렇게나 정하기 때문에, [처음부터]를 누를 때마다 결과가 조금씩 달라요.</li>
        </ul>
      </ConceptNote>

      <ExperimentQuestion
        questions={[
          { text: '은닉층 0개로 동그라미를 배워 보세요. 몇 퍼센트까지 올라가나요?', hint: '곧은 선 하나로 안쪽 점을 둘러쌀 수 있을까요?' },
          { text: '동그라미를 둘러싸려면 뉴런이 적어도 몇 개 있어야 할까요? 1개, 2개, 3개로 해 보세요.', hint: '선을 몇 개 그어야 닫힌 모양이 생기는지 떠올려 보세요.' },
          { text: '같은 설정에서 학습률만 0.001, 0.1, 10으로 바꾸고 그래프 모양을 비교해 보세요.' },
          { text: '파란 점 무리 가운데에 주황 점을 하나 찍고 계속 배우게 해 보세요. 잘못 붙인 정답표가 있으면 실제 AI에는 어떤 일이 생길까요?' },
        ]}
      />
    </div>
  )
}
