// The voice recording and vision board photos live in IndexedDB, on this device only.
// Stored as bytes: older iOS versions lose Blobs.

function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("dawnkeep", 2);
    r.onupgradeneeded = () => {
      const has = r.result.objectStoreNames;
      if (!has.contains("audio")) r.result.createObjectStore("audio");
      if (!has.contains("photos")) r.result.createObjectStore("photos", { keyPath: "id" });
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); resolve(r.result); };
    r.onerror = () => reject(r.error);
  });
}

async function run(store, mode, action) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const request = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function saveRecording(blob) {
  const value = { type: blob.type, bytes: await blob.arrayBuffer() };
  await run("audio", "readwrite", (s) => s.put(value, "vision"));
}

export async function loadRecording() {
  const value = await run("audio", "readonly", (s) => s.get("vision"));
  return value ? new Blob([value.bytes], { type: value.type }) : null;
}

export const deleteRecording = () => run("audio", "readwrite", (s) => s.delete("vision"));

/** Shrinks a photo before saving, so a board stays small and quick. */
export async function addPhoto(file) {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1200 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("photo"))), "image/jpeg", 0.82));
  const bytes = await blob.arrayBuffer();
  await run("photos", "readwrite", (s) => s.put({ id: Date.now() + Math.random(), type: "image/jpeg", caption: "", bytes }));
}

export const loadPhotos = async () => (await run("photos", "readonly", (s) => s.getAll())).sort((a, b) => a.id - b.id);
export const updatePhoto = (photo) => run("photos", "readwrite", (s) => s.put(photo));
export const deletePhoto = (id) => run("photos", "readwrite", (s) => s.delete(id));
export const photoURL = (photo) => URL.createObjectURL(new Blob([photo.bytes], { type: photo.type }));
