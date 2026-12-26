import type { Theme } from '../data/themas'

export const ThemeAdvice = ({ theme, when }: { theme: Theme; when?: string }) => (
  <div className="theme">
    <h3>{theme.label}</h3>
    {when && <p className="muted">{when}</p>}
    <p>{theme.advice}</p>
    {theme.tips && <ul>{theme.tips.map((t) => <li key={t}>{t}</li>)}</ul>}
  </div>
)
