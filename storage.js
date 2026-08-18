import { db, storage } from "./firebase";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";

// This module recreates the window.storage.get/set/delete interface
// (originally provided by the Claude Artifacts runtime) using a real
// Firebase backend, so the app works standalone on Netlify.
//
// - Plain data (the prashn/aashwasan lists) -> Firestore document
// - File attachments (PDFs/images) -> Firebase Storage, with only
//   metadata + a download URL kept in Firestore (Firestore documents
//   are capped at 1MB, too small for base64 PDFs).

const isFileKey = (key) => key.includes("-file:");

async function setValue(key, value, shared) {
  const docRef = doc(db, "app-data", key);

  if (isFileKey(key)) {
    const record = JSON.parse(value);
    if (record && record.dataUrl) {
      // Upload the actual bytes to Firebase Storage instead of
      // stuffing base64 into Firestore.
      const blob = await (await fetch(record.dataUrl)).blob();
      const fileRef = ref(storage, `attachments/${key}`);
      await uploadBytes(fileRef, blob, { contentType: record.type || "application/octet-stream" });
      const url = await getDownloadURL(fileRef);
      const meta = {
        name: record.name,
        type: record.type,
        size: record.size,
        uploadedAt: record.uploadedAt,
        url,
      };
      await setDoc(docRef, { value: JSON.stringify(meta) });
      return { key, value: JSON.stringify(meta), shared };
    }
  }

  await setDoc(docRef, { value });
  return { key, value, shared };
}

async function getValue(key, shared) {
  const docRef = doc(db, "app-data", key);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  const data = snap.data();

  if (isFileKey(key)) {
    const meta = JSON.parse(data.value);
    // Downstream code (FileViewerModal, <a download>) expects a
    // `dataUrl` field to point at — a remote URL works the same way.
    const record = { ...meta, dataUrl: meta.url };
    return { key, value: JSON.stringify(record), shared };
  }

  return { key, value: data.value, shared };
}

async function deleteValue(key, shared) {
  const docRef = doc(db, "app-data", key);
  await deleteDoc(docRef);

  if (isFileKey(key)) {
    try {
      await deleteObject(ref(storage, `attachments/${key}`));
    } catch (e) {
      // file may not exist in Storage (already removed) — ignore
    }
  }

  return { key, deleted: true, shared };
}

if (typeof window !== "undefined") {
  window.storage = {
    get: getValue,
    set: setValue,
    delete: deleteValue,
    list: async () => null, // not used by this app
  };
}
