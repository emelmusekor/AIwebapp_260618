import { initPathfinding, astarStep, type PathfindingState } from '@/simulations/pathfinding/index'
import { initKMeans, kmeansStep, generatePresetPoints } from '@/simulations/kmeans/algorithm'
import type { KMeansState } from '@/simulations/kmeans/types'
import { computeBoundary } from '@/simulations/supervised/knn'
import type { LabeledPoint } from '@/simulations/supervised/types'
import { fitPolynomial, evalPoly } from '@/simulations/regression/polyfit'
import { loadPreset, trainStep } from '@/simulations/perceptron/perceptron'
import { initGridWorld, qStep, resetEpisode } from '@/simulations/gridworld/qlearning'
import type { CellKind, GridWorldParams } from '@/simulations/gridworld/types'
import { fit, INK, BLUE, RED, GREEN, LINE, type FigureFactory } from './types'

const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) => {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}

/* ── 미로: A*가 길을 찾아간다 ── */
const MAZE = [
  '..........#.......',
  '.S....#...#...#...',
  '......#...#...#...',
  '..#####...#...#...',
  '......#.......#...',
  '......#...#####...',
  '###...#...#.......',
  '......#...#....G..',
  '..........#.......',
]
export const mazeFigure: FigureFactory = () => {
  const find = (ch: string) => {
    const row = MAZE.findIndex((l) => l.includes(ch))
    return { row, col: MAZE[row].indexOf(ch) }
  }
  const walls = MAZE.flatMap((l, row) => [...l].flatMap((c, col) => (c === '#' ? [{ row, col }] : [])))
  const make = () =>
    initPathfinding({ rows: MAZE.length, cols: MAZE[0].length, start: find('S'), goal: find('G'), walls, algorithm: 'astar' })
  let s: PathfindingState = make()
  let hold = 0
  return {
    interval: 90,
    warmup: 45,
    tick() {
      if (!s.done) s = astarStep(s)
      else if (++hold > 25) { s = make(); hold = 0 }
    },
    draw(g, w, h) {
      const { cell, x, y } = fit(w, h, s.cols, s.rows)
      const path = new Set(s.done ? s.path.map((p) => `${p.row},${p.col}`) : [])
      s.grid.forEach((line, r) => line.forEach((c, col) => {
        g.fillStyle =
          c.type === 'wall' ? INK : c.type === 'start' ? GREEN : c.type === 'goal' ? RED
          : path.has(`${r},${col}`) ? '#f0b323' : c.state === 'visited' ? '#b9caf5' : c.state === 'frontier' ? '#7d9bea' : '#e8ecf2'
        g.fillRect(x + col * cell + 0.5, y + r * cell + 0.5, cell - 1, cell - 1)
      }))
    },
  }
}

/* ── 군집: 중심점이 옮겨 가며 점의 색이 바뀐다 ── */
export const kmeansFigure: FigureFactory = () => {
  const points = generatePresetPoints()
  let seed = 3
  let s: KMeansState = initKMeans({ k: 3, points, maxIterations: 50, seed })
  let shown = s.centroids.map((c) => ({ ...c }))
  let frame = 0
  return {
    interval: 70,
    warmup: 0,
    tick() {
      shown = shown.map((c, i) => ({ id: c.id, x: c.x + (s.centroids[i].x - c.x) * 0.2, y: c.y + (s.centroids[i].y - c.y) * 0.2 }))
      if (++frame % 12 === 0 && !s.converged) s = kmeansStep(s)
      if (frame > 80 && s.converged) {
        s = initKMeans({ k: 3, points, maxIterations: 50, seed: ++seed })
        frame = 0
      }
    },
    draw(g, w, h) {
      const m = Math.min(w, h)
      const px = (v: number) => (w - m) / 2 + (v / 100) * m
      const py = (v: number) => (h - m) / 2 + (v / 100) * m
      const colors = [BLUE, RED, GREEN]
      s.points.forEach((p) => dot(g, px(p.x), py(p.y), m * 0.022, colors[p.clusterId]))
      shown.forEach((c) => {
        dot(g, px(c.x), py(c.y), m * 0.055, '#fff')
        dot(g, px(c.x), py(c.y), m * 0.04, colors[c.id])
      })
    },
  }
}

/* ── 결정경계: 점 하나가 움직이면 경계도 따라 바뀐다 ── */
export const knnFigure: FigureFactory = () => {
  const base: LabeledPoint[] = [
    { x: 16, y: 22, label: 0 }, { x: 32, y: 40, label: 0 }, { x: 14, y: 62, label: 0 }, { x: 40, y: 14, label: 0 },
    { x: 68, y: 22, label: 1 }, { x: 84, y: 44, label: 1 }, { x: 72, y: 60, label: 1 }, { x: 88, y: 16, label: 1 },
    { x: 30, y: 84, label: 2 }, { x: 54, y: 76, label: 2 }, { x: 74, y: 88, label: 2 }, { x: 50, y: 92, label: 2 },
  ]
  let t = 0
  let points = base
  let cells = computeBoundary(points, 3, 22)
  return {
    interval: 110,
    warmup: 0,
    tick() {
      t += 0.07
      points = [...base, { x: 50 + Math.cos(t) * 28, y: 48 + Math.sin(t * 1.7) * 26, label: 1 }]
      cells = computeBoundary(points, 3, 22)
    },
    draw(g, w, h) {
      const tint = ['#c6d3fa', '#f8d1c1', '#bfe3da']
      const solid = [BLUE, RED, GREEN]
      cells.forEach((c) => {
        g.fillStyle = tint[c.predictedLabel]
        g.fillRect(((c.x - 100 / 44) / 100) * w, ((c.y - 100 / 44) / 100) * h, w / 22 + 1, h / 22 + 1)
      })
      points.forEach((p, i) => {
        const r = i === base.length ? 6 : 4
        dot(g, (p.x / 100) * w, (p.y / 100) * h, r + 1.5, '#fff')
        dot(g, (p.x / 100) * w, (p.y / 100) * h, r, solid[p.label])
      })
    },
  }
}

/* ── 회귀: 차수를 올리면 선이 점을 따라 구부러진다 ── */
export const regressionFigure: FigureFactory = () => {
  const points = [8, 16, 24, 32, 41, 50, 59, 68, 76, 84, 93].map((x, i) => ({
    x, y: 50 + 26 * Math.sin(x / 15) + [6, -5, 4, -7, 5, 3, -6, 7, -3, 5, -4][i],
  }))
  const degrees = [1, 2, 3, 5, 8]
  const curve = (d: number) => {
    const c = fitPolynomial(points, d)
    return Array.from({ length: 61 }, (_, i) => evalPoly(6 + (i * 89) / 60, c))
  }
  let idx = 2
  let target = curve(degrees[idx])
  let shown = target
  let frame = 0
  return {
    interval: 80,
    warmup: 0,
    tick() {
      if (++frame % 22 === 0) { idx = (idx + 1) % degrees.length; target = curve(degrees[idx]) }
      shown = shown.map((v, i) => v + (target[i] - v) * 0.22)
    },
    draw(g, w, h) {
      const py = (v: number) => h - ((v + 5) / 110) * h
      g.strokeStyle = BLUE
      g.lineWidth = 3
      g.beginPath()
      shown.forEach((v, i) => g.lineTo(((6 + (i * 89) / 60) / 100) * w, py(v)))
      g.stroke()
      points.forEach((p) => dot(g, (p.x / 100) * w, py(p.y), 4, INK))
      g.fillStyle = INK
      g.font = '600 13px sans-serif'
      g.fillText(`${degrees[idx]}차식`, 10, h - 10)
    },
  }
}

/* ── 퍼셉트론: 직선 하나가 두 무리를 가르며 자리를 잡는다 ── */
export const perceptronFigure: FigureFactory = () => {
  let s = loadPreset('linear', 2)
  let frame = 0
  return {
    interval: 80,
    warmup: 0,
    tick() {
      for (let i = 0; i < 3; i++) s = trainStep(s)
      if (++frame > 90) { s = loadPreset('linear', 2); frame = 0 }
    },
    draw(g, w, h) {
      const m = Math.min(w, h)
      const ox = (w - m) / 2
      const oy = (h - m) / 2
      const [a, b] = s.weights
      const n = 20
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        g.fillStyle = a * ((i + 0.5) / n) + b * ((j + 0.5) / n) + s.bias >= 0 ? '#f8d1c1' : '#c6d3fa'
        g.fillRect(ox + (i * m) / n, oy + (j * m) / n, m / n + 1, m / n + 1)
      }
      s.points.forEach((p) => dot(g, ox + (p.x / 100) * m, oy + (p.y / 100) * m, 4, p.label ? RED : BLUE))
    },
  }
}

/* ── 강화학습: 칸마다 가장 좋은 방향이 생겨난다 ── */
const LAYOUT: CellKind[][] = [
  ['empty', 'empty', 'empty', 'trap', 'goal'],
  ['empty', 'wall', 'empty', 'wall', 'empty'],
  ['empty', 'empty', 'empty', 'empty', 'empty'],
  ['wall', 'empty', 'wall', 'empty', 'trap'],
  ['start', 'empty', 'empty', 'empty', 'empty'],
]
const PARAMS: GridWorldParams = { rows: 5, cols: 5, goalReward: 10, trapReward: -5, stepReward: -0.1, gamma: 0.9, epsilon: 0.15, alpha: 0.5 }
export const gridworldFigure: FigureFactory = () => {
  let s = initGridWorld(PARAMS, LAYOUT)
  const step = () => { s = s.done || s.totalStep > 2000 ? resetEpisode(s) : qStep(s, PARAMS) }
  return {
    interval: 120,
    warmup: 500,
    tick() {
      step()
      if (s.episode > 120) s = initGridWorld(PARAMS, LAYOUT)
    },
    draw(g, w, h) {
      const { cell, x, y } = fit(w, h, 5, 5)
      LAYOUT.forEach((line, r) => line.forEach((kind, c) => {
        const cx = x + c * cell
        const cy = y + r * cell
        g.fillStyle = kind === 'wall' ? INK : kind === 'goal' ? GREEN : kind === 'trap' ? RED : '#fff'
        g.fillRect(cx + 1, cy + 1, cell - 2, cell - 2)
        const q = s.qTable[`${r},${c}`]
        if (kind !== 'empty' && kind !== 'start') return
        if (!q) return
        const entries = Object.entries(q).filter(([, v]) => v !== 0)
        if (!entries.length) return
        const [best] = entries.sort((p, n) => n[1] - p[1])[0]
        const angle = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[best as 'up']
        g.save()
        g.translate(cx + cell / 2, cy + cell / 2)
        g.rotate(angle)
        g.fillStyle = LINE
        g.beginPath()
        g.moveTo(cell * 0.28, 0)
        g.lineTo(-cell * 0.18, -cell * 0.2)
        g.lineTo(-cell * 0.18, cell * 0.2)
        g.fillStyle = '#8b97ad'
        g.fill()
        g.restore()
      }))
      dot(g, x + (s.agentPos.col + 0.5) * cell, y + (s.agentPos.row + 0.5) * cell, cell * 0.24, BLUE)
    },
  }
}

/* ── 토큰: 낱말 하나가 다른 낱말을 보는 정도 ── */
export const tokenFigure: FigureFactory = () => {
  const words = ['고양이가', '생선을', '맛있게', '먹었다']
  let sel = 0
  let frame = 0
  return {
    interval: 300,
    warmup: 0,
    tick() { if (++frame % 5 === 0) sel = (sel + 1) % words.length },
    draw(g, w, h) {
      const size = Math.max(13, Math.min(16, w / 16))
      g.font = `600 ${size}px sans-serif`
      g.textAlign = 'center'
      const xs = words.map((_, i) => ((i + 0.5) * w) / words.length)
      const y = h * 0.74
      words.forEach((_, i) => {
        if (i === sel) return
        const weight = 1 / (1 + Math.abs(i - sel) * 0.8)
        g.strokeStyle = BLUE
        g.globalAlpha = 0.25 + weight * 0.75
        g.lineWidth = 1 + weight * 6
        g.beginPath()
        g.moveTo(xs[sel], y - size - 6)
        g.quadraticCurveTo((xs[sel] + xs[i]) / 2, y - size - 22 - Math.abs(i - sel) * h * 0.14, xs[i], y - size - 6)
        g.stroke()
      })
      g.globalAlpha = 1
      words.forEach((t, i) => {
        g.fillStyle = i === sel ? BLUE : INK
        g.fillText(t, xs[i], y)
      })
    },
  }
}
