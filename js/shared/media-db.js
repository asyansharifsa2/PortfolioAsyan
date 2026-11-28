// js/shared/media-db.js
// Lightweight IndexedDB storage for locally uploaded images/videos/logos in Admin mode.

const DB_NAME = 'PortfolioAsyanMediaDB';
const DB_VERSION = 1;
const STORE_NAME = 'media';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(key, fileOrBlob) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(fileOrBlob, key);
    tx.oncomplete = () => resolve(`idb://${key}`);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getMediaBlobUrl(idbUri) {
  if (!idbUri || !idbUri.startsWith('idb://')) return idbUri;
  const key = idbUri.slice(6);
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        if (req.result) {
          resolve(URL.createObjectURL(req.result));
        } else {
          resolve('');
        }
      };
      req.onerror = () => resolve('');
    });
  } catch {
    return '';
  }
}

export async function clearAllMediaBlobs() {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}
