const PATHS = {
  timer: 'M12 21a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15zM12 14V10M9.500 3h5M12 3v3M18 7l1.500-1.500',
  chart: 'M4 20h16M7 16v-4M12 16V6M17 16v-7',
  star: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900L12 16.900l-5.300 2.800 1.100-5.900L3.500 9.700l5.900-.8z',
  moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z',
  bike: 'M9 16a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0zM22 16a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0zM5.500 16l4-7h6l3 7M12.500 16l-3-7M8 9h3M15.500 9V6.500H18',
  weight: 'M3 10v4M6 7.500v9M18 7.500v9M21 10v4M6 12h12',
  sun: 'M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 5v3M4.6 9.6l2 1.6M19.4 9.6l-2 1.6',
  mountain: 'M2.5 19 9 7l4 7 2.5-4 6 9zM7 10.8l2 1.7 1.7-1.7',
  flag: 'M6 21V4M6 5c4-2 7 2 12 0v9c-5 2-8-2-12 0',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17l2.2 2.2L20 15',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  alert: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.2',
  close: 'M6 6l12 12M18 6 6 18',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5 10 17.5 19.5 7',
  drop: 'M12 3.5c3.5 4.2 6 7.300 6 10.500a6 6 0 0 1-12 0c0-3.200 2.500-6.300 6-10.500z',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
}
export type IconName = keyof typeof PATHS

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
)
