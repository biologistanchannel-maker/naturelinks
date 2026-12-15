import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-analytics.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

// Firebase web configuration. Firebase API keys identify the project; secure
// access to data with Firebase Authentication and Security Rules.
const firebaseConfig = {
  apiKey: "AIzaSyCD-U57aegcvyQeZjK36vMdAn4DjT4Mvlk",
  authDomain: "hindukushbiodiversity.firebaseapp.com",
  projectId: "hindukushbiodiversity",
  storageBucket: "hindukushbiodiversity.firebasestorage.app",
  messagingSenderId: "731989085908",
  appId: "1:731989085908:web:e25ae1ce271a76afa23541",
  measurementId: "G-9X8EGF3VDQ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const loginForm = document.getElementById("admin-login-form");
const loginEmail = document.getElementById("admin-email");
const loginPassword = document.getElementById("admin-password");
const loginSubmit = document.getElementById("admin-login-submit");
const loginStatus = document.getElementById("admin-login-status");
const logoutButton = document.getElementById("admin-logout");
const adminButton = document.getElementById("admin-login-open");

function showLoginStatus(message, isError) {
  loginStatus.textContent = message;
  loginStatus.hidden = false;
  loginStatus.setAttribute("role", isError ? "alert" : "status");
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginSubmit.disabled = true;
  loginSubmit.textContent = "Signing in…";
  loginStatus.hidden = true;

  try {
    await signInWithEmailAndPassword(auth, loginEmail.value.trim(), loginPassword.value);
    loginForm.reset();
  } catch (error) {
    const messages = {
      "auth/invalid-credential": "Email or password is incorrect. Check your details and try again.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/too-many-requests": "Too many attempts. Please wait a while and try again.",
      "auth/operation-not-allowed": "Email/password sign-in is not enabled for this Firebase project.",
      "auth/network-request-failed": "Could not reach Firebase. Check your internet connection and try again."
    };
    showLoginStatus(messages[error.code] || "Sign-in failed. Check your credentials and Firebase Authentication settings.", true);
  } finally {
    loginSubmit.disabled = false;
    loginSubmit.textContent = "Sign in";
  }
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    await signOut(auth);
  } catch (error) {
    showLoginStatus("Could not sign out. Please try again.", true);
    console.error("Firebase sign-out failed.", error);
  } finally {
    logoutButton.disabled = false;
  }
});

onAuthStateChanged(auth, (user) => {
  const signedIn = Boolean(user);
  loginForm.hidden = signedIn;
  logoutButton.hidden = !signedIn;
  adminButton.querySelector(".admin-login-btn__label").textContent = signedIn ? "Administrator" : "Admin Login";
  adminButton.setAttribute("aria-label", signedIn ? "Administrator account" : "Administrator login");
  if (signedIn) {
    showLoginStatus("Signed in as " + user.email + ".", false);
  } else {
    loginStatus.hidden = true;
  }
}, (error) => {
  showLoginStatus("Could not check the Firebase sign-in session. Reload the page and try again.", true);
  console.error("Firebase auth state listener failed.", error);
});

// Analytics is only available in supported browser contexts (typically HTTPS
// or localhost), so gracefully skip initialization when it is unsupported.
isSupported()
  .then((supported) => {
    if (supported) getAnalytics(app);
  })
  .catch((error) => {
    console.warn("Firebase Analytics could not be initialized.", error);
  });
