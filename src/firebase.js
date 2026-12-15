import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDbVOFe9JuH0spgfpNJRK4DpsGtorG_7eg",
  authDomain: "pokedex-registry.firebaseapp.com",
  projectId: "pokedex-registry",
  storageBucket: "pokedex-registry.firebasestorage.app",
  messagingSenderId: "838348770132",
  appId: "1:838348770132:web:672fa96ffe8d4d7b3156c1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);