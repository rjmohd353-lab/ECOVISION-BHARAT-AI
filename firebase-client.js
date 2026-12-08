
"use strict";

// ==========================================
// ECOVISION BHARAT AI — FIREBASE CLIENT
// ==========================================

const firebaseConfig = {
  apiKey: "AIzaSyAtqHS6o0pxW4UFZzuhnneCpKUjMbVhXaM",
  authDomain: "ecovision-bharat-platform.firebaseapp.com",
  projectId: "ecovision-bharat-platform",
  storageBucket: "ecovision-bharat-platform.firebasestorage.app",
  messagingSenderId: "63042505667",
  appId: "1:63042505667:web:441cc45b711d23348b8b76",
  measurementId: "G-3RKMZJBGJ3"
};

try {
  if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
  }

  window.ecoAuth = firebase.auth();
  window.ecoDB = firebase.firestore();

  console.log("FIREBASE WEB: CONNECTED");
  console.log("AUTH: READY");
  console.log("FIRESTORE: READY");

} catch (error) {
  console.error("FIREBASE WEB ERROR:", error.message);
}
