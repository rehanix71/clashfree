// Everything stays in the student's own browser. Nothing is sent to a server.
const PREFIX = 'clashfree:'

export function read(key, fallback) {
  try {
    const text = localStorage.getItem(PREFIX + key)
    return text === null ? fallback : JSON.parse(text)
  } catch { return fallback }
}

export function write(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return true } catch { return false }
}

export function remove(key) {
  try { localStorage.removeItem(PREFIX + key) } catch { /* storage is off, so nothing was saved */ }
}
