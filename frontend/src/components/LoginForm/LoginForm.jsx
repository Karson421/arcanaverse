/**
 * React component for the login view.
 *
 * This component displays a form that allows the user to log in with their username and password.
 * The component handles form submission, validation, and error handling, and communicates with
 * the backend server to authenticate the user and redirect them to the appropriate page.
 */

import { useContext, useState } from 'react';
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

  // While Firebase is trying to load the existing session, this shows a loading message.
  if (loginLoading) {
    return (
      <div className="absolute inset-0 flex items-center justify-center w-full h-full">
        <Loading text="Logging in..." />
      </div>
    );
  }

  async function handleSignIn(loginFunction, ...params) {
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
      console.error(error);
      const errorCause = error.cause || params[params.length - 1]?.cause;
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
            messages[error.code] ||
            'Google sign-in could not complete. Please try again.',
        });
        setEmailSignInError();
      } else if (errorCause === 'sign_in_with_email') {
        setEmailSignInError({
          message:
            error.response?.status === 401 ||
            error.code === 'auth/invalid-credential'
              ? 'Check your email and password and try again.'
              : error.message,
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
      <FormTitle title="Login" subtitle="Please enter your credentials" />
      <div className="arc-account-fields">
        {(import.meta.env.DEV ||
          import.meta.env.VITE_GUEST_LOGIN === 'true') && (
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
            <small>showcase@example.com · arcana-showcase-demo</small>
          </div>
        )}
        {Email()}
        {Password()}
        {ErrorMessage(emailSignInError)}
        {SignInButton()}
        {auth && (
          <>
            <AuthDivider />
            {ErrorMessage(googleSignInError)}
            {SignInWithGoogleButton()}
          </>
        )}
        {!auth && (
          <div className="arc-account-divider" aria-hidden="true">
            <span>New to ArcanaVerse?</span>
          </div>
        )}
        {IDontHaveAnAccountButton()}
      </div>
    </FormContainer>
  );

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

  function SignInButton() {
    return (
      <Button
        name="login-button"
        text="Sign in"
        onClick={async () =>
          handleSignIn(logInWithEmailAndPassword, email, password, {
            cause: 'sign_in_with_email',
          })
        }
        size="lg"
        color="red"
      />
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
        text="I don't have an account"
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
