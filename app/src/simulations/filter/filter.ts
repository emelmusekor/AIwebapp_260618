/** 3×3 필터(합성곱). 그림은 0(검정)..255(흰색) 값의 정사각형이고, 가장자리 밖은 가장 가까운 칸을 되풀이한다. */

export const SIZE = 24
export type Picture = number[] // SIZE*SIZE
export type Kernel = number[] // 9개, 왼쪽 위부터

const clampIndex = (v: number) => Math.max(0, Math.min(SIZE - 1, v))

/** (x, y)를 가운데로 하는 3×3 밝기 */
export function windowAt(p: Picture, x: number, y: number): number[] {
  const out: number[] = []
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) out.push(p[clampIndex(y + dy) * SIZE + clampIndex(x + dx)])
  }
  return out
}

export function calc(values: number[], k: Kernel) {
  const sum = values.reduce((s, v, i) => s + v * k[i], 0)
  const weight = k.reduce((s, v) => s + v, 0)
  const divisor = weight > 0 ? weight : 1
  const raw = sum / divisor
  // 숫자를 모두 더해 0이면 밝기가 바뀌는 곳을 찾는 필터라서 음수도 크기만 쓴다
  const value = Math.round(Math.max(0, Math.min(255, weight === 0 ? Math.abs(raw) : raw)))
  return { sum, divisor, weight, value }
}

export function applyFilter(p: Picture, k: Kernel): Picture {
  return Array.from({ length: SIZE * SIZE }, (_, i) => calc(windowAt(p, i % SIZE, Math.floor(i / SIZE)), k).value)
}

export const PRESETS: { id: string; label: string; kernel: Kernel; tells: string }[] = [
  { id: 'same', label: '그대로', kernel: [0, 0, 0, 0, 1, 0, 0, 0, 0], tells: '가운데 칸만 1이라 원래 그림이 그대로 나와요.' },
  { id: 'blur', label: '흐리게', kernel: [1, 1, 1, 1, 1, 1, 1, 1, 1], tells: '둘레 9칸의 평균을 내서 경계가 흐려져요.' },
  { id: 'sharp', label: '또렷하게', kernel: [0, -1, 0, -1, 5, -1, 0, -1, 0], tells: '둘레와 다른 만큼을 더 벌려서 경계가 또렷해져요.' },
  { id: 'vertical', label: '세로 윤곽', kernel: [-1, 0, 1, -2, 0, 2, -1, 0, 1], tells: '왼쪽과 오른쪽 밝기가 다른 곳, 곧 세로 선만 밝게 나와요.' },
  { id: 'horizontal', label: '가로 윤곽', kernel: [-1, -2, -1, 0, 0, 0, 1, 2, 1], tells: '위와 아래 밝기가 다른 곳, 곧 가로 선만 밝게 나와요.' },
  { id: 'edge', label: '모든 윤곽', kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1], tells: '둘레와 밝기가 다른 곳만 남기고 평평한 곳은 검게 만들어요.' },
]

function paint(inside: (x: number, y: number) => number): Picture {
  return Array.from({ length: SIZE * SIZE }, (_, i) => inside(i % SIZE, Math.floor(i / SIZE)))
}

const within = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1

export const PICTURES: { id: string; label: string; make: () => Picture }[] = [
  {
    id: 'house', label: '집',
    make: () => paint((x, y) => {
      if (within(x, y, 10, 15, 13, 20)) return 40 // 문
      if (within(x, y, 7, 13, 9, 15) || within(x, y, 15, 13, 17, 15)) return 255 // 창
      if (within(x, y, 5, 11, 18, 20)) return 150 // 벽
      if (y >= 4 && y <= 10 && Math.abs(x - 11.5) <= y - 2.5) return 70 // 지붕
      if (y > 20) return 110 // 땅
      return 225
    }),
  },
  {
    id: 'shapes', label: '동그라미와 네모',
    make: () => paint((x, y) => {
      if ((x - 7) ** 2 + (y - 8) ** 2 <= 22) return 240
      if (within(x, y, 12, 12, 20, 20)) return 160
      return 30
    }),
  },
  { id: 'blank', label: '빈 칸에 그리기', make: () => paint(() => 255) },
]

/** 과제 채점용. 세로 경계 하나, 가로 경계 하나, 평평한 그림에 필터를 써 본다. */
export function findsOnly(k: Kernel, direction: 'vertical' | 'horizontal'): boolean {
  const vertical = paint((x) => (x < 12 ? 40 : 200))
  const horizontal = paint((_, y) => (y < 12 ? 40 : 200))
  const flat = paint(() => 120)
  const strongest = (p: Picture) => Math.max(...applyFilter(p, k))
  const [yes, no] = direction === 'vertical' ? [vertical, horizontal] : [horizontal, vertical]
  return strongest(yes) >= 100 && strongest(no) === 0 && strongest(flat) === 0
}

/** 그림을 오른쪽으로 한 칸 옮기는 필터인지 */
export function shiftsRight(k: Kernel): boolean {
  return k[3] > 0 && k.every((v, i) => i === 3 || v === 0)
}
