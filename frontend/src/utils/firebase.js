import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const configured = Object.values(config).every(Boolean);
export const auth = configured
  ? getAuth(getApps()[0] || initializeApp(config))
  : null;
function requireAuth() {
  if (!auth)
    throw new Error(
      'Firebase authentication is not configured for this installation.',
    );
  return auth;
}
async function withToken(credential) {
  return { accessToken: await credential.user.getIdToken() };
}
export async function signInWithGoogle() {
  return withToken(
    await signInWithPopup(requireAuth(), new GoogleAuthProvider()),
  );
}
export async function logInWithEmailAndPassword(email, password) {
  return withToken(
    await signInWithEmailAndPassword(requireAuth(), email, password),
  );
}
export async function registerWithEmailAndPassword(name, email, password) {
  const credential = await createUserWithEmailAndPassword(
    requireAuth(),
    email,
    password,
  );
  await updateProfile(credential.user, { displayName: name });
  // The API only accepts verified email accounts, so send the link right away.
  await sendEmailVerification(credential.user);
  return withToken(credential);
}
export async function sendPasswordReset(email) {
  return sendPasswordResetEmail(requireAuth(), email);
}
export async function logout() {
  if (auth) await signOut(auth);
}
