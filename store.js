// Saves the client list in this browser. To share it between devices, replace
// openStore() with a database that offers the same calls and requires sign-in.
const KEY = 'vlora-store';
const listeners = [];

function read() {
  return JSON.parse(localStorage.getItem(KEY) || '{}');
}

function write(change) {
  const all = read();
  change(all);
  localStorage.setItem(KEY, JSON.stringify(all));
  listeners.forEach(fn => fn());
}

function subscribe(fn) {
  listeners.push(fn);
  fn();
}

export function openStore() {
  try { read(); } catch { return null; }
  addEventListener('storage', e => { if (e.key === KEY) listeners.forEach(fn => fn()); });
  return {
    doc: path => ({
      set: async data => write(all => { all[path] = data; }),
      update: async data => write(all => { all[path] = { ...all[path], ...data }; }),
      delete: async () => write(all => { delete all[path]; }),
      onSnapshot: fn => subscribe(() => {
        const data = read()[path];
        fn({ exists: data !== undefined, data: () => data });
      }),
    }),
    collection: name => ({
      onSnapshot: fn => subscribe(() => fn({
        docs: Object.entries(read())
          .filter(([path]) => path.startsWith(name + '/'))
          .map(([path, data]) => ({ id: path.slice(name.length + 1), data: () => data })),
      })),
    }),
  };
}

// Only hides the staff link. This is not a login.
export function isStaff() {
  try { return localStorage.getItem('vlora-staff') === '1'; } catch { return false; }
}

export function markStaff() {
  try { localStorage.setItem('vlora-staff', '1'); } catch {}
}

// Uploaded documents, kept in this browser only.
function withFiles(mode, run) {
  return new Promise((done, fail) => {
    const open = indexedDB.open('vlora-files', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('files', mode), result = run(tx.objectStore('files'));
      tx.oncomplete = () => { db.close(); done(result); };
      tx.onabort = () => { db.close(); fail(tx.error); };
    };
  });
}

export const files = {
  put: (key, file) => withFiles('readwrite', s => { s.put(file, key); }),
  del: key => withFiles('readwrite', s => { s.delete(key); }),
  clear: () => withFiles('readwrite', s => { s.clear(); }),
  all: async () => {
    const [keys, values] = await withFiles('readonly', s => [s.getAllKeys(), s.getAll()]);
    return Object.fromEntries(keys.result.map((k, i) => [k, values.result[i]]));
  },
};
