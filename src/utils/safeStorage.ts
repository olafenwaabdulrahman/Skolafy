// Safe Storage Utility with in-memory fallback for sandboxed/cross-origin iframes
const memoryStorage: Record<string, string> = {};

export const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      // Storage blocked in iframe/sandbox
    }
    return memoryStorage[key] !== undefined ? memoryStorage[key] : null;
  },

  setItem: (key: string, value: string): void => {
    try {
      if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {
      // Storage blocked in iframe/sandbox
    }
    memoryStorage[key] = String(value);
  },

  removeItem: (key: string): void => {
    try {
      if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch (e) {}
    delete memoryStorage[key];
  },

  clear: (): void => {
    try {
      if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage) {
        window.localStorage.clear();
      }
    } catch (e) {}
    for (const k of Object.keys(memoryStorage)) {
      delete memoryStorage[k];
    }
  },

  getAllKeys: (): string[] => {
    try {
      if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage) {
        return Object.keys(window.localStorage);
      }
    } catch (e) {}
    return Object.keys(memoryStorage);
  }
};
