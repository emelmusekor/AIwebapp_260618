import { useEffect, useRef } from 'react'
import type { FigureFactory } from '@/figures/types'

/** 첫 화면의 작은 그림. 화면에 보이는 동안만 그린다. */
export function LiveFigure({ factory, className }: { factory: FigureFactory; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    const figure = factory()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer: number | undefined
    let visible = false

    const paint = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      figure.draw(g, w, h)
    }

    const loop = () => {
      window.clearTimeout(timer)
      if (!visible || document.hidden || still) return
      figure.tick()
      paint()
      timer = window.setTimeout(loop, figure.interval)
    }

    for (let i = 0; i < figure.warmup; i++) figure.tick()
    paint()

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      loop()
    })
    observer.observe(canvas)
    const resize = new ResizeObserver(paint)
    resize.observe(canvas)
    document.addEventListener('visibilitychange', loop)

    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
      resize.disconnect()
      document.removeEventListener('visibilitychange', loop)
    }
  }, [factory])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
