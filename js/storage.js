// Kleiner Speicher über localStorage mit Namensraum.
// Klappt localStorage nicht (Privatmodus, gesperrt), wird still im Arbeitsspeicher weitergemacht.

export const NS = 'patchwork:';
export const NS_PREVIEW = 'patchwork:vorschau:';

export function createStore(namespace, backend) {
  const memory = new Map();

  function read(key) {
    const full = namespace + key;
    if (memory.has(full)) return memory.get(full);
    try {
      return backend ? backend.getItem(full) : null;
    } catch {
      return null;
    }
  }

  function write(key, raw) {
    const full = namespace + key;
    try {
      if (!backend) throw new Error('kein Speicher');
      backend.setItem(full, raw);
      memory.delete(full);
    } catch {
      memory.set(full, raw);
    }
  }

  return {
    get(key, fallback) {
      const raw = read(key);
      if (raw === null || raw === undefined) return fallback;
      try {
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      write(key, JSON.stringify(value));
    },
    remove(key) {
      const full = namespace + key;
      memory.delete(full);
      try {
        if (backend) backend.removeItem(full);
      } catch {
        /* egal */
      }
    },
  };
}
