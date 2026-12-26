export type Lang = 'nl' | 'en'
export const LANGS: { id: Lang; label: string }[] = [{ id: 'nl', label: 'Nederlands' }, { id: 'en', label: 'English' }]

let current: Lang = 'nl'
export const setLang = (lang: Lang) => {
  current = lang
}
/** Kiest de tekst in de gekozen taal. Schrijf nooit een losse tekst zonder t(). */
export const t = <T,>(nl: T, en: T): T => (current === 'en' ? en : nl)
export const locale = () => t('nl-NL', 'en-GB')
export const num = (n: number) => n.toLocaleString(locale())
