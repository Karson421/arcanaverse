/**
 * React component for the login view.
 *
 * This component displays a form that allows the user to log in with their username and password.
 * The component handles form submission, validation, and error handling, and communicates with
 * the backend server to authenticate the user and redirect them to the appropriate page.
 */

import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField, Button } from 'gestalt';
import PropTypes from 'prop-types';

import {
  auth,
  logInWithEmailAndPassword,
  signInWithGoogle,
} from '$/utils/firebase.js';

import Loading from '$/components/LoadingAnimation';
import { API_CONFIG } from '$/constants/config';
import { AppContext } from '$/context/AppContextProvider';
import FormContainer from '../../components/FormContainer';
import FormTitle from '../../components/FormTitle';
import { validateEmail } from '$/utils';
import apiClient from '$/utils/apiClient';
import './AccountForms.css';

const Login = ({ loginLoading = false, setLoginLoading }) => {
  const { login } = useContext(AppContext);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailSignInError, setEmailSignInError] = useState(null);
  const [googleSignInError, setGoogleSignInError] = useState(null);

  const [emailErrorMsg, setEmailErrorMsg] = useState(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState(null);

  const navigate = useNavigate();
  const guest =
    import.meta.env.DEV || import.meta.env.VITE_GUEST_LOGIN === 'true';
  // Guards against a double tap firing two sign-in requests before React
  // re-renders the loading view.
  const busyRef = useRef(false);
  useEffect(() => {
    if (!loginLoading) busyRef.current = false;
  }, [loginLoading]);

  // While Firebase is trying to load the existing session, this shows a loading message.
  if (loginLoading) {
    return (
      <div className="absolute inset-0 flex items-center justify-center w-full h-full">
        <Loading text="Logging in..." />
      </div>
    );
  }

  async function handleSignIn(loginFunction, ...params) {
    if (loginLoading || busyRef.current) return;
    busyRef.current = true;
    setEmailSignInError(null);
    setGoogleSignInError(null);
    try {
      setLoginLoading(true);
      if (
        (import.meta.env.DEV || import.meta.env.VITE_GUEST_LOGIN === 'true') &&
        loginFunction === logInWithEmailAndPassword &&
        params[0] === 'showcase@example.com'
      ) {
        const response = await apiClient.post('/showcase/login', {
          email: params[0],
          password: params[1],
        });
        login(response.data.user);
        busyRef.current = false;
        setLoginLoading(false);
        return;
      }
      const user = await loginFunction(...params);
      const { cause } = params[params.length - 1];
      if (!user || !user.accessToken) {
        throw new Error('Could not get user access token from Firebase', {
          cause,
        });
      }

      setLoginLoading(true);
      // Send the user access token to our own backend server using centralized endpoint config
      const loginResponse = await apiClient.post(API_CONFIG.ENDPOINTS.LOGIN, {
        firebaseToken: user.accessToken,
      });

      if (!loginResponse.data.user) {
        throw new Error('Error: No user data returned from the server', {
          cause,
        });
      }
      // login
      login(loginResponse.data.user);
    } catch (error) {
      const errorCause = error.cause || params[params.length - 1]?.cause;
      const status = error.response?.status;
      const backend = error.response?.data;
      const rateLimited =
        status === 429
          ? 'Too many attempts. Wait a minute and try again.'
          : null;
      const needsVerification =
        backend?.code === 'email_not_verified'
          ? backend.message ||
            'Please verify your email address, then sign in again.'
          : null;
      if (errorCause === 'sign_in_with_google') {
        const messages = {
          'auth/popup-blocked': 'Allow pop-ups for ArcanaVerse and try again.',
          'auth/popup-closed-by-user':
            'The Google sign-in window was closed. You can try again.',
          'auth/account-exists-with-different-credential':
            'An account already exists for this email. Sign in with your original method.',
        };
        setGoogleSignInError({
          message:
            rateLimited ||
            needsVerification ||
            messages[error.code] ||
            'Google sign-in could not complete. Please try again.',
        });
        setEmailSignInError();
      } else if (errorCause === 'sign_in_with_email') {
        setEmailSignInError({
          message:
            needsVerification ||
            rateLimited ||
            (status === 401 || error.code === 'auth/invalid-credential'
              ? 'Check your email and password and try again.'
              : 'Sign-in is unavailable right now. Please try again.'),
        });
        setGoogleSignInError();
      }
      // In a normal flow if there is no error, the loading state won't be set to false.
      // The "getUserProfile" function will set it to false.
      setLoginLoading(false);
    }
  }

  return (
    <FormContainer withBackground={false}>
      <FormTitle
        title={guest ? 'ArcanaVerse' : 'Login'}
        subtitle={
          guest
            ? 'Ask a question, draw three cards and explore your reading.'
            : 'Sign in to continue.'
        }
      />
      <div className="arc-account-fields">
        {guest && (
          <div className="arc-demo-access">
            <button
              type="button"
              onClick={() =>
                handleSignIn(
                  logInWithEmailAndPassword,
                  'showcase@example.com',
                  'arcana-showcase-demo',
                  { cause: 'sign_in_with_email' },
                )
              }
            >
              Use the demo account <span aria-hidden="true">↗</span>
            </button>
            <small>
              No sign-up needed. Use sample details and a fictional question.
            </small>
          </div>
        )}
        {ErrorMessage(emailSignInError)}
        {guest && !auth ? (
          <details className="arc-demo-manual">
            <summary>Sign in with demo credentials</summary>
            <small>showcase@example.com · arcana-showcase-demo</small>
            {credentials()}
          </details>
        ) : (
          credentials()
        )}
        {auth && (
          <>
            <AuthDivider />
            {ErrorMessage(googleSignInError)}
            {SignInWithGoogleButton()}
          </>
        )}
        {IDontHaveAnAccountButton()}
      </div>
    </FormContainer>
  );

  function credentials() {
    return (
      <form
        className="arc-credentials"
        onSubmit={(e) => {
          e.preventDefault();
          handleSignIn(logInWithEmailAndPassword, email, password, {
            cause: 'sign_in_with_email',
          });
        }}
      >
        {Email()}
        {Password()}
        <button className="arc-login-submit" type="submit">
          Sign in
        </button>
      </form>
    );
  }
  function Email() {
    return (
      <div>
        <TextField
          id="email"
          label="Email"
          placeholder="Please enter your email address"
          name="email"
          type="email"
          size="lg"
          onChange={(e) => setEmail(e.value)}
          onBlur={validateEmail(setEmailErrorMsg)}
          onFocus={() => setEmailErrorMsg(null)}
          value={email}
          errorMessage={emailErrorMsg}
        />
      </div>
    );
  }

  function Password() {
    return (
      <div>
        <TextField
          id="password"
          label="Password"
          placeholder="Please enter your password"
          name="password"
          size="lg"
          type="password"
          onChange={(e) => setPassword(e.value)}
          onBlur={(e) => {
            if (!e.value) {
              setPasswordErrorMsg('Password is required');
            } else {
              setPasswordErrorMsg(null);
            }
          }}
          onFocus={() => setPasswordErrorMsg(null)}
          errorMessage={passwordErrorMsg}
          value={password}
        />
      </div>
    );
  }

  function AuthDivider() {
    return (
      <div
        className="flex items-center text-center mt-3 
          before:relative before:inline-block  before:w-1/2 before:h-px before:bg-gray-300 before:right-[0.5em]
          after:relative after:inline-block  after:w-1/2 after:h-px after:bg-gray-300 after:left-[0.5em]"
      >
        Or
      </div>
    );
  }

  function ErrorMessage(error) {
    return (
      error &&
      error.message && (
        <div className="arc-account-error" role="alert">
          {error.message}
        </div>
      )
    );
  }

  function SignInWithGoogleButton() {
    return (
      <Button
        text="Sign in with Google"
        type="button"
        size="lg"
        onClick={async () =>
          handleSignIn(signInWithGoogle, { cause: 'sign_in_with_google' })
        }
      />
    );
  }

  function IDontHaveAnAccountButton() {
    return (
      <Button
        text={auth ? "I don't have an account" : 'Sign up options'}
        size="lg"
        color="transparent"
        onClick={() => navigate('/sign-up')}
      />
    );
  }
};

Login.propTypes = {
  loginLoading: PropTypes.bool.isRequired,
  setLoginLoading: PropTypes.func.isRequired,
};

export default Login;
