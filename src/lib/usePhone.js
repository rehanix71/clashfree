import { useSyncExternalStore } from 'react'

const useWidth = (width) => {
  const query = matchMedia(`(max-width: ${width}px)`)
  const listen = (change) => {
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }
  const get = () => query.matches
  return () => useSyncExternalStore(listen, get, get)
}

// The same widths as the rules in styles.css.
export const usePhone = useWidth(760)
// Below this width there is no room for the classes of a time beside the week.
export const useNarrow = useWidth(1279)
