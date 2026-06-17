import { getApps, initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

// Using default application credentials since we are in Cloud Run environment
// which automatically provides the necessary credentials through the metadata server.
if (getApps().length === 0) {
  initializeApp({
    projectId: "core-lambda-wcf5x",
  });
}

export const adminDb = getFirestore();
export const adminAuth = getAuth();
