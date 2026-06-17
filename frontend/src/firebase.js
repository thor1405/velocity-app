import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Temporary fallback keys for local development. 
// For a production launch, you'll grab these exact values from a free Firebase Console project!
const firebaseConfig = {
  apiKey: "AIzaSyAGqhYC9ElS0Rv4y2VMpIch5ZH0IomvALs",
  authDomain: "sample-c920a.firebaseapp.com",
  projectId: "sample-c920a",
  storageBucket: "sample-c920a.firebasestorage.app",
  messagingSenderId: "662010477587",
  appId: "1:662010477587:web:b3123d46dc053b677013e6"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();