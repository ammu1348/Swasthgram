
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from "firebase/auth";

import { auth, googleProvider } from "./firebase";

import { API_BASE_URL } from "../config";

export { API_BASE_URL };

export const saveAuthSession = (data) => {
  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));
};

export const clearAuthSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  sessionStorage.removeItem("activeConversationId");
};

export const getFirebaseErrorMessage = (error, fallback = "Authentication failed") => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.request && !error?.response) {
    return `Could not reach the server. Please check your internet connection and try again.`;
  }

  const code = error?.code;

  switch (code) {
    case "auth/email-already-in-use":
      return `This email is already registered. Please login.`;
    case "auth/weak-password":
      return `Password must contain at least 6 characters.`;
    case "auth/invalid-email":
      return `Please enter a valid email address.`;
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return `Invalid email or password.`;
    case "auth/operation-not-allowed":
      return `This sign-in method is not available right now. Please try another way to sign in.`;
    case "auth/unauthorized-domain":
      return `Sign-in is not available from this website right now. Please try again later.`;
    case "auth/popup-closed-by-user":
      return `Google sign-in popup was closed. Please try again.`;
    case "auth/cancelled-popup-request":
      return `Another Google sign-in popup is already running.`;
    case "auth/popup-blocked":
      return `Popup was blocked by your browser. Please allow popups and try again.`;
    case "auth/account-exists-with-different-credential":
      return `An account already exists with this email using a different sign-in method.`;
    case "auth/too-many-requests":
      return `Too many attempts. Please wait a moment and try again.`;
    case "auth/network-request-failed":
      return `Network error. Please check your internet connection.`;
    default:
      return fallback;
  }
};

// Email/Password Signup
export const registerWithFirebase = async (name, email, password) => {
  const userCredential = await createUserWithEmailAndPassword(
    auth,
    email,
    password
  );

  if (name) {
    await updateProfile(userCredential.user, {
      displayName: name,
    });
  }

  return userCredential.user;
};

// Email/Password Login
export const loginWithFirebase = async (email, password) => {
  const userCredential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return userCredential.user;
};

// Google Sign-In / Sign-Up Popup
export const signInWithGooglePopup = async () => {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
};

// Forgot Password
export const resetFirebasePassword = async (email) => {
  await sendPasswordResetEmail(auth, email);
};

// Logout
export const logoutFromFirebase = async () => {
  await signOut(auth);
};
