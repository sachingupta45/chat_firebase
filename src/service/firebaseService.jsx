// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// import { firestore } from "firebase/firstore";
import { getDatabase } from "firebase/database";
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged
} from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDMk5l_jV8u-3JnGXFeLgL4akw76s2TZH8",
  authDomain: "aitrip-9bf59.firebaseapp.com",
  projectId: "aitrip-9bf59",
  storageBucket: "aitrip-9bf59.firebasestorage.app",
  messagingSenderId: "987991787328",
  appId: "1:987991787328:web:3d4ab2fd230a543be79ca5",
  measurementId: "G-PEE45E19RJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// const db = firestore(app);
const firedb = getDatabase(app);
export const googleProvider = new GoogleAuthProvider();
export const auth = getAuth(app);
export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

// Email/Password Authentication
export const signUpWithEmail = (email, password) =>
  createUserWithEmailAndPassword(auth, email, password);

export const signInWithEmail = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

export const logoutUser = () => signOut(auth);

export const resetPassword = (email) => sendPasswordResetEmail(auth, email);

export { onAuthStateChanged };

export default firedb;