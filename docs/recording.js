// The voice recording lives in IndexedDB. Stored as bytes: older iOS versions lose Blobs.

function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("dawnkeep", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("audio");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function run(mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("audio", mode);
      const request = action(tx.objectStore("audio"));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function saveRecording(blob) {
  const value = { type: blob.type, bytes: await blob.arrayBuffer() };
  await run("readwrite", (s) => s.put(value, "vision"));
}

export async function loadRecording() {
  const value = await run("readonly", (s) => s.get("vision"));
  return value ? new Blob([value.bytes], { type: value.type }) : null;
}

export const deleteRecording = () => run("readwrite", (s) => s.delete("vision"));
