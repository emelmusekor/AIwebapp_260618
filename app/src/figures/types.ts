export interface Figure {
  /** 그림을 한 장 넘기는 간격(ms) */
  interval: number
  /** 처음 보이기 전에 미리 넘겨 둘 장 수 */
  warmup: number
  tick: () => void
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
}

export type FigureFactory = () => Figure

export const INK = '#15213b'
export const BLUE = '#2349c9'
export const RED = '#d94f20'
export const GREEN = '#0d7a66'
export const LINE = '#cfd6e0'

/** 가운데에 놓는 정사각형 칸 */
export function fit(w: number, h: number, cols: number, rows: number) {
  const cell = Math.min(w / cols, h / rows)
  return { cell, x: (w - cell * cols) / 2, y: (h - cell * rows) / 2 }
}
