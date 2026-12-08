import type { ReactNode } from 'react'

export function Sec({ children }: { children: ReactNode }) { return <div className="frr-sec">{children}</div> }

export function NumField({ label, value, onChange, step = 1, min, hint }: {
  label: string; value: number | null; onChange(v: number | null): void; step?: number; min?: number; hint?: string
}) {
  return (
    <label className="frr-field" title={hint}>
      <span>{label}</span>
      <input className="input sm" type="number" step={step} min={min} value={value ?? ''}
        onChange={e => onChange(e.target.value === '' ? null : Number(e.target.value))} />
      {hint && <span className="frr-hint">{hint}</span>}
    </label>
  )
}

export function Seg<T extends string>({ options, value, onChange }: { options: { key: T; label: string; title?: string }[]; value: T; onChange(v: T): void }) {
  return (
    <div className="frr-seg">
      {options.map(o => (
        <button key={o.key} className={`btn sm${o.key === value ? ' on' : ''}`} title={o.title} onClick={() => onChange(o.key)}>{o.label}</button>
      ))}
    </div>
  )
}

export function Check({ label, value, onChange, hint }: { label: ReactNode; value: boolean; onChange(v: boolean): void; hint?: string }) {
  return <label className="frr-check" title={hint}><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /> {label}</label>
}

/** One value with its worked math under it (CLAUDE.md rule 16). */
export function Row({ k, v, m, tone }: { k: string; v: ReactNode; m?: string; tone?: 'pos' | 'neg' }) {
  return (
    <div className="frr-row">
      <span className="k">{k}</span>
      <span className={`v${tone ? ` ${tone}` : ''}`}>{v}</span>
      {m && <span className="m">= {m}</span>}
    </div>
  )
}

export function Tile({ l, v, s, tone }: { l: string; v: ReactNode; s?: string; tone?: 'pos' | 'neg' }) {
  return <div className="frr-tile"><div className="l">{l}</div><div className={`v${tone ? ` ${tone}` : ''}`}>{v}</div>{s && <div className="s">{s}</div>}</div>
}

export const tone = (v: number) => (v > 0.005 ? 'pos' : v < -0.005 ? 'neg' : undefined)
