import { FirebaseError } from "firebase/app";

export function getFirebaseAuthErrorMessage(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : "";
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in instead.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Email or password is incorrect. Please try again.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/weak-password":
      return "Choose a stronger password with at least 8 characters.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email. Sign in using its existing method.";
    case "auth/unauthorized-domain":
      return "This app domain is not authorized for Firebase Authentication. Add the current hostname, including the LAN address if used, under Firebase Console > Authentication > Settings > Authorized domains.";
    case "auth/popup-closed-by-user":
      return "Sign-in was canceled.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Allow popups and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Could not reach Firebase. Check your connection and try again.";
    case "auth/requires-recent-login":
      return "For security, sign in again before changing your password.";
    default:
      return error instanceof Error
        ? error.message
        : "Authentication failed. Please try again.";
  }
}
