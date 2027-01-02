import styles from './SimulationPanel.module.css'

interface SimulationPanelProps {
  explanation: string
  step?: number
  extra?: React.ReactNode
}

export function SimulationPanel({ explanation, step, extra }: SimulationPanelProps) {
  return (
    <section className={styles.panel} aria-live="polite">
      <p className={styles.explanation}>{explanation}</p>
      {step !== undefined && <span className={styles.step}>{step}번째 걸음</span>}
      {extra && <div className={styles.extra}>{extra}</div>}
    </section>
  )
}
