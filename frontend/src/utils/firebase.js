// Local showcase mode: authentication is deliberately disabled.
const unavailable = async () => { throw new Error('Authentication is unavailable in the local showcase.'); };
export const auth = null;
export const signInWithGoogle = unavailable;
export const sendPasswordReset = unavailable;
export const registerWithEmailAndPassword = unavailable;
export const logInWithEmailAndPassword = unavailable;
export const logout = async () => {};
