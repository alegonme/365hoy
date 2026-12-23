// A single opt-in record keeps the four settings together. Never store readings.
export const preferenceKey = '365hoy.preferences.v1';
const legacyKeys = ['hoy-language', 'hoy-liturgy', 'hoy-free', 'hoy-civil-calendar'];

export function createPreferences(getStorage) {
  function remove(keys) {
    let complete = true;
    for (const key of keys) {
      try {
        getStorage().removeItem(key);
      } catch {
        complete = false;
      }
    }
    return complete;
  }

  function read() {
    try {
      const raw = getStorage().getItem(preferenceKey);
      if (!raw || raw.length > 512) return null;
      const value = JSON.parse(raw);
      if (value?.remember !== true || typeof value.free !== 'boolean') return null;
      if (![value.language, value.liturgy, value.civil].every(item => typeof item === 'string')) return null;
      return value;
    } catch {
      return null;
    }
  }

  function save({ language, liturgy, civil, free }) {
    try {
      const data = JSON.stringify({ remember: true, language, liturgy, civil, free });
      getStorage().setItem(preferenceKey, data);
      return true;
    } catch {
      return false;
    }
  }

  return {
    read, save,
    clear: () => remove([preferenceKey, ...legacyKeys]),
    removeLegacy: () => remove(legacyKeys)
  };
}
