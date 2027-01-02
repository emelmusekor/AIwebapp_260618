import styles from './ConceptNote.module.css'

interface ConceptNoteProps {
  title: string
  variant?: 'info' | 'warning' | 'limit'
  children: React.ReactNode
}

export function ConceptNote({ title, variant = 'info', children }: ConceptNoteProps) {
  return (
    <section className={`${styles.note} ${styles[variant]}`}>
      <h2 className={styles.heading}>{title}</h2>
      <div className={styles.body}>{children}</div>
    </section>
  )
}
