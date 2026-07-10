const DB_NAME = "roadlens_offline";
const STORE_NAME = "pending_complaints";
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      reject(new Error("IndexedDB is only available in the browser"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function dataURLtoBlob(dataurl: string): Blob {
  const arr = dataurl.split(",");
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

export async function saveComplaint(payload: {
  description: string;
  roadId: number;
  lat: number;
  lng: number;
  imageBase64: string | null;
  savedAt: number;
}): Promise<string> {
  const db = await openDB();
  const tempRef = `OFFLINE-${Date.now()}`;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    const record = {
      payload,
      tempRef,
    };
    const request = store.add(record);
    request.onsuccess = () => resolve(tempRef);
    request.onerror = () => reject(request.error);
  });
}

export async function getPending(): Promise<any[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error("IndexedDB error in getPending:", error);
    return [];
  }
}

export async function flushPending(apiFn: (url: string, payload: any, config?: any) => Promise<any>): Promise<void> {
  const db = await openDB();
  const records = await getPending();

  for (const record of records) {
    try {
      const { payload } = record;
      let res;
      if (payload.imageBase64) {
        const blob = dataURLtoBlob(payload.imageBase64);
        const file = new File([blob], "offline_evidence.jpg", { type: blob.type });
        const formData = new FormData();
        formData.append("raw_description", payload.description);
        formData.append("road_id", String(payload.roadId));
        formData.append("latitude", String(payload.lat));
        formData.append("longitude", String(payload.lng));
        formData.append("image", file);

        res = await apiFn("/complaints/with-image", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      } else {
        res = await apiFn("/complaints", {
          raw_description: payload.description,
          road_id: payload.roadId,
          latitude: payload.lat,
          longitude: payload.lng,
        });
      }

      // Delete on success
      await new Promise<void>((resolve, reject) => {
        const deleteTx = db.transaction(STORE_NAME, "readwrite");
        const deleteStore = deleteTx.objectStore(STORE_NAME);
        const deleteReq = deleteStore.delete(record.id);
        deleteReq.onsuccess = () => resolve();
        deleteReq.onerror = () => reject(deleteReq.error);
      });
    } catch (err) {
      console.error(`Failed to sync offline complaint ${record.tempRef}:`, err);
      // Stop loop if it was a network failure
      break;
    }
  }
}
