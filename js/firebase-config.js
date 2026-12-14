// firebase-config.js - Connect the project to Firebase.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
// Configuration identifies the Firebase web project.
const firebaseConfig = {
  apiKey: "AIzaSyDSqVat-GRTTpqWXJt9as0pNHZ6noFgcn8",
  authDomain: "renewright-405f4.firebaseapp.com",
  projectId: "renewright-405f4",
  storageBucket: "renewright-405f4.firebasestorage.app",
  messagingSenderId: "808998766728",
  appId: "1:808998766728:web:f8b2f0aa411e538dd9773d",
  measurementId: "G-54Y18F5ECX"
};
// Initialize the Firebase application.
const app = initializeApp(firebaseConfig);
// Make Firebase Authentication available to other files.
export const auth = getAuth(app);
// Make Firestore database available to other files.
export const db = getFirestore(app);
