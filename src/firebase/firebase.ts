import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut,
  updateProfile,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  query, 
  getDocs, 
  deleteDoc, 
  writeBatch,
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';

// Your web app's Firebase configuration for Dhyaan Mudra
const firebaseConfig = {
  apiKey: "AIzaSyBxU3XGmKdPgfSpLXsA38gUHZCKe90hcnE",
  authDomain: "dhyaan-mudra.firebaseapp.com",
  projectId: "dhyaan-mudra",
  storageBucket: "dhyaan-mudra.firebasestorage.app",
  messagingSenderId: "364188993226",
  appId: "1:364188993226:web:84b125dc185b20f842d633"
};

// Initialize Firebase App singleton
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Initialize Cloud Firestore (default database on dhyaan-mudra project)
export const db = getFirestore(app);

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  firebaseSignOut,
  updateProfile,
  onAuthStateChanged,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  getDocs,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  onSnapshot
};
export type { User };
