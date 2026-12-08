
/* =========================================================
   ECOVISION BHARAT AI
   FIREBASE AUTHENTICATION V1
   Email/Password + Google + Firestore User Profile
   ========================================================= */

"use strict";

(() => {
  const auth = window.ecoAuth;
  const db = window.ecoDB;

  if (!auth || !db) {
    console.error("Firebase Auth UI: Firebase is not initialized.");
    return;
  }

  let currentUser = null;
  let mode = "login";

  const style = document.createElement("style");
  style.textContent = `
    #ecoAuthButton {
      position: fixed;
      top: 14px;
      right: 14px;
      z-index: 9998;
      padding: 10px 15px;
      border: 1px solid #b7e4c7;
      border-radius: 24px;
      background: #ffffff;
      color: #176b3a;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 3px 12px #00000015;
    }

    #ecoAuthOverlay {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 10000;
      background: #07150ed9;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }

    #ecoAuthCard {
      width: 100%;
      max-width: 410px;
      background: #ffffff;
      color: #17251c;
      border-radius: 20px;
      padding: 26px;
      box-shadow: 0 20px 70px #00000045;
      font-family: Arial, sans-serif;
      position: relative;
    }

    #ecoAuthCard h2 {
      margin: 0 0 8px;
      font-size: 24px;
    }

    #ecoAuthCard p {
      color: #647568;
      font-size: 13px;
      line-height: 1.5;
    }

    #ecoAuthCard input {
      width: 100%;
      box-sizing: border-box;
      padding: 13px;
      margin: 7px 0;
      border: 1px solid #d5e2d8;
      border-radius: 10px;
      font-size: 14px;
      outline-color: #218c4b;
    }

    #ecoAuthCard button {
      width: 100%;
      padding: 13px;
      margin-top: 10px;
      border: 0;
      border-radius: 10px;
      font-weight: 700;
      cursor: pointer;
      font-size: 14px;
    }

    #ecoAuthSubmit {
      background: #198b4b;
      color: white;
    }

    #ecoGoogleButton {
      background: #f1f5f2;
      color: #26382c;
      border: 1px solid #dce6de !important;
    }

    #ecoAuthSwitch {
      background: transparent;
      color: #167a40;
    }

    #ecoAuthLogout {
      background: #fff0f0;
      color: #b42318;
    }

    #ecoAuthClose {
      position: absolute;
      top: 12px;
      right: 14px;
      width: auto !important;
      padding: 5px 10px !important;
      margin: 0 !important;
      background: transparent;
      color: #647568;
      font-size: 22px !important;
    }

    #ecoAuthMessage {
      min-height: 20px;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    #ecoAuthUserInfo {
      padding: 12px;
      border-radius: 12px;
      background: #eff8f1;
      margin: 14px 0;
      overflow-wrap: anywhere;
    }

    #ecoAuthCard [hidden] {
      display: none !important;
    }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "ecoAuthOverlay";

  overlay.innerHTML = `
    <div id="ecoAuthCard">
      <button id="ecoAuthClose" type="button" aria-label="Close">×</button>

      <div id="ecoAuthForm">
        <h2 id="ecoAuthTitle">Welcome Back</h2>
        <p id="ecoAuthSubtitle">
          Sign in to your EcoVision Bharat account.
        </p>

        <input
          id="ecoAuthName"
          type="text"
          placeholder="Full name"
          autocomplete="name"
          hidden
        />

        <input
          id="ecoAuthEmail"
          type="email"
          placeholder="Email address"
          autocomplete="email"
          required
        />

        <input
          id="ecoAuthPassword"
          type="password"
          placeholder="Password (minimum 6 characters)"
          autocomplete="current-password"
          required
        />

        <button id="ecoAuthSubmit" type="button">
          Sign In
        </button>

        <button id="ecoGoogleButton" type="button">
          Continue with Google
        </button>

        <button id="ecoAuthSwitch" type="button">
          Create a new account
        </button>
      </div>

      <div id="ecoAuthAccount" hidden>
        <h2>Your EcoVision Account</h2>
        <div id="ecoAuthUserInfo"></div>
        <button id="ecoAuthLogout" type="button">
          Sign Out
        </button>
      </div>

      <p id="ecoAuthMessage" role="status"></p>
    </div>
  `;

  document.body.appendChild(overlay);

  const $ = (id) => document.getElementById(id);

  const authButton = document.createElement("button");
  authButton.id = "ecoAuthButton";
  authButton.type = "button";
  authButton.textContent = "Sign In";
  document.body.appendChild(authButton);

  function showMessage(message, isError = false) {
    $("ecoAuthMessage").textContent = message;
    $("ecoAuthMessage").style.color =
      isError ? "#b42318" : "#167a40";
  }

  function openPanel() {
    $("ecoAuthMessage").textContent = "";

    if (currentUser) {
      $("ecoAuthForm").hidden = true;
      $("ecoAuthAccount").hidden = false;

      $("ecoAuthUserInfo").textContent =
        (currentUser.displayName || "EcoVision Citizen") +
        " · " + (currentUser.email || "");
    } else {
      $("ecoAuthForm").hidden = false;
      $("ecoAuthAccount").hidden = true;
      setMode(mode);
    }

    overlay.style.display = "flex";
  }

  function closePanel() {
    overlay.style.display = "none";
  }

  function setMode(nextMode) {
    mode = nextMode;

    const signup = mode === "signup";

    $("ecoAuthTitle").textContent =
      signup ? "Create Account" : "Welcome Back";

    $("ecoAuthSubtitle").textContent =
      signup
        ? "Join EcoVision Bharat and start your green journey."
        : "Sign in to your EcoVision Bharat account.";

    $("ecoAuthName").hidden = !signup;

    $("ecoAuthPassword").autocomplete =
      signup ? "new-password" : "current-password";

    $("ecoAuthSubmit").textContent =
      signup ? "Create Account" : "Sign In";

    $("ecoAuthSwitch").textContent =
      signup
        ? "Already have an account? Sign In"
        : "Create a new account";
  }

  async function saveUserProfile(user) {
    const userRef = db.collection("users").doc(user.uid);
    const existing = await userRef.get();

    const profile = {
      uid: user.uid,
      email: user.email || "",
      displayName: user.displayName || "",
      photoURL: user.photoURL || "",
      role: "citizen",
      providers: (user.providerData || []).map(
        (provider) => provider.providerId
      ),
      emailVerified: Boolean(user.emailVerified),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!existing.exists) {
      profile.createdAt =
        firebase.firestore.FieldValue.serverTimestamp();
    }

    await userRef.set(profile, { merge: true });
  }

  async function handleSignup() {
    const name = $("ecoAuthName").value.trim();
    const email = $("ecoAuthEmail").value.trim();
    const password = $("ecoAuthPassword").value;

    if (!name) {
      showMessage("Please enter your full name.", true);
      return;
    }

    if (!email || password.length < 6) {
      showMessage("Enter a valid email and password of at least 6 characters.", true);
      return;
    }

    const button = $("ecoAuthSubmit");
    button.disabled = true;
    button.textContent = "Creating account...";

    try {
      const result = await auth.createUserWithEmailAndPassword(
        email,
        password
      );

      await result.user.updateProfile({
        displayName: name
      });

      await saveUserProfile(result.user);

      showMessage("Account created successfully.");
    } catch (error) {
      showMessage(error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = "Create Account";
    }
  }

  async function handleLogin() {
    const email = $("ecoAuthEmail").value.trim();
    const password = $("ecoAuthPassword").value;

    if (!email || !password) {
      showMessage("Enter your email and password.", true);
      return;
    }

    const button = $("ecoAuthSubmit");
    button.disabled = true;
    button.textContent = "Signing in...";

    try {
      const result = await auth.signInWithEmailAndPassword(
        email,
        password
      );

      await saveUserProfile(result.user);
      showMessage("Signed in successfully.");
    } catch (error) {
      showMessage(error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = "Sign In";
    }
  }

  async function handleGoogleLogin() {
    const button = $("ecoGoogleButton");
    button.disabled = true;
    button.textContent = "Connecting to Google...";

    try {
      const provider = new firebase.auth.GoogleAuthProvider();

      const result = await auth.signInWithPopup(provider);

      await saveUserProfile(result.user);
      showMessage("Google sign-in successful.");
    } catch (error) {
      showMessage(error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = "Continue with Google";
    }
  }

  async function handleLogout() {
    try {
      await auth.signOut();
      showMessage("You have signed out.");
      closePanel();
    } catch (error) {
      showMessage(error.message, true);
    }
  }

  authButton.addEventListener("click", openPanel);
  $("ecoAuthClose").addEventListener("click", closePanel);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closePanel();
  });

  $("ecoAuthSwitch").addEventListener("click", () => {
    setMode(mode === "login" ? "signup" : "login");
    showMessage("");
  });

  $("ecoAuthSubmit").addEventListener("click", () => {
    if (mode === "signup") {
      handleSignup();
    } else {
      handleLogin();
    }
  });

  $("ecoGoogleButton").addEventListener(
    "click",
    handleGoogleLogin
  );

  $("ecoAuthLogout").addEventListener(
    "click",
    handleLogout
  );

  auth.onAuthStateChanged(async (user) => {
    currentUser = user;

    if (user) {
      authButton.textContent =
        user.displayName || "My Account";

      try {
        await saveUserProfile(user);
      } catch (error) {
        console.error("Firestore profile save failed:", error);
      }
    } else {
      authButton.textContent = "Sign In";
    }

    if (overlay.style.display === "flex") {
      openPanel();
    }
  });

  window.EcoVisionAuth = {
    open: openPanel,
    logout: handleLogout,
    getCurrentUser: () => currentUser,
    getIdToken: async () =>
      currentUser ? currentUser.getIdToken() : null
  };

  console.log("EcoVision Firebase Authentication UI ready.");
})();
