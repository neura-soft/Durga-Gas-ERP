// Firebase Core
import { initializeApp } from "firebase/app";

// Firebase Services
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics"; // optional

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAlYAXJ6tfCcoDm9q3hes60b__e7oWqO94",
  authDomain: "neurasoft-gas-erp.firebaseapp.com",
  projectId: "neurasoft-gas-erp",
  storageBucket: "neurasoft-gas-erp.firebasestorage.app",
  messagingSenderId: "608585216382",
  appId: "1:608585216382:web:c6aa6016908ede731b832f",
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