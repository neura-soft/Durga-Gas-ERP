// Firebase Core
import { initializeApp } from "firebase/app";

// Firebase Services
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics"; // optional

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDUa-207vM4vL3WhhgAq8v9pP-4WDF1wx4",
  authDomain: "devi-gases.firebaseapp.com",
  projectId: "devi-gases",
  storageBucket: "devi-gases.firebasestorage.app",
  messagingSenderId: "396129329643",
  appId: "1:396129329643:web:3c84f73e66dfe5f07679ae",
  measurementId: "YOUR_MEASUREMENT_ID" // optional (if available)
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Optional Analytics (only works in production build)
export const analytics =
  typeof window !== "undefined" ? getAnalytics(app) : null;