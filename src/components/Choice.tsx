import { useId } from 'react'

interface Props<T extends string | number> {
  label: string
  options: { id: T; label: string }[]
  value: T | undefined
  onChange: (v: T) => void
}

export function Choice<T extends string | number>({ label, options, value, onChange }: Props<T>) {
  const name = useId()
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.id}>
            <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
