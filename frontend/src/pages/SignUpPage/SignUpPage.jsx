/**
 * React component for the sign up form.
 *
 * This component displays a form that allows the user to sign up for a new account with the
 * application. The form may include fields for the user's name, email address, password, and
 * other relevant information, as well as validation and error handling logic to ensure that
 * the user's inputs are accurate and complete.
 *
 * The component may interact with other components or services to provide additional functionality,
 * such as social media integrations or email verification, and may communicate with the backend
 * server to create a new user account and store the user's information securely. The component may
 * also use third-party libraries or services, such as form validation or password strength
 * indicators, to enhance the user experience and provide additional security features.
 */

import { useEffect, useRef, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { TextField, Button } from 'gestalt';

import { auth, registerWithEmailAndPassword } from '$/utils/firebase.js';

import Loading from '$/components/LoadingAnimation';
import FormContainer from '../../components/FormContainer';
import FormTitle from '../../components/FormTitle';
import { AppContext } from '$/context/AppContextProvider';
import { API_CONFIG } from '$/constants/config';
import apiClient from '$/utils/apiClient';
import { validateEmail } from '$/utils';
import { SEO_TITLE } from '$/constants/seo';
import '../../components/LoginForm/AccountForms.css';

const SignUp = () => {
  const { isLoggedIn, login } = useContext(AppContext);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [verificationEmail, setVerificationEmail] = useState(null);
  const busyRef = useRef(false);

  const [usernameErrorMsg, setUsernameErrorMsg] = useState(null);
  const [emailErrorMsg, setEmailErrorMsg] = useState(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState(null);
  const [confirmPasswordErrorMsg, setConfirmPasswordErrorMsg] = useState(null);

  const navigate = useNavigate();

  // This hook captures the callback from the Firebase authentication provider.
  // It detects if the User has been authenticated and redirects to the home page.
  useEffect(() => {
    if (isLoggedIn) {
      navigate('/');
    }
  }, [isLoggedIn, navigate]);

  // While Firebase is trying to load the existing session, this shows a loading message.
  if (loading) {
    return (
      <main className="arc-signup">
        <div className="arc-signup-panel">
          <Loading text="Creating your account..." />
        </div>
      </main>
    );
  }

  if (verificationEmail) {
    return (
      <main className="arc-signup arc-signup-panel">
        <title>{SEO_TITLE.SIGN_UP}</title>
        <h1>Check your inbox</h1>
        <p>
          We sent a verification link to <strong>{verificationEmail}</strong>.
          Verify your email address, then sign in.
        </p>
        <button
          type="button"
          className="arc-login-submit"
          onClick={() => navigate('/home')}
        >
          Go to sign in
        </button>
      </main>
    );
  }

  function handleNameChange(event) {
    const { value } = event;

    if (value.length > 50) {
      return;
    }
    setUsername(value);
  }

  async function handleSignUpWithEmail(userName, email, password) {
    if (busyRef.current) return;
    busyRef.current = true;
    setError(null);
    setLoading(true);
    try {
      // Creates a user in Firebase Authentication, not User DB
      const user = await registerWithEmailAndPassword(
        userName,
        email,
        password,
      );

      if (!user) {
        throw new Error('Error: registering by email and password failed');
      }
      // Send the user access token to our own backend server using centralized endpoint config
      const loginResponse = await apiClient.post(API_CONFIG.ENDPOINTS.LOGIN, {
        firebaseToken: user.accessToken,
      });

      if (!loginResponse.data.user) {
        throw new Error('Error: No user data returned from the server');
      }

      login(loginResponse.data.user);
    } catch (error) {
      if (error.response?.data?.code === 'email_not_verified') {
        setVerificationEmail(email);
      } else {
        setError(error);
      }
      console.error('Sign up error:', error);
    }
    busyRef.current = false;
    setLoading(false);
  }

  if (!auth) {
    const guest =
      import.meta.env.DEV || import.meta.env.VITE_GUEST_LOGIN === 'true';
    return (
      <main className="arc-signup arc-signup-panel">
        <title>{SEO_TITLE.SIGN_UP}</title>
        <h1>Sign up</h1>
        <p>
          Personal registration is unavailable on this site.
          {guest &&
            ' Try a reading with the demo account instead. No email or password is required.'}
        </p>
        <button
          type="button"
          className="arc-login-submit"
          onClick={() => navigate('/home')}
        >
          Back to sign in
        </button>
      </main>
    );
  }

  const isDisabled =
    !auth ||
    !username.trim() ||
    !email.trim() ||
    !password ||
    !confirmPassword ||
    Boolean(
      usernameErrorMsg ||
        emailErrorMsg ||
        passwordErrorMsg ||
        confirmPasswordErrorMsg,
    );

  return (
    <div className="arc-signup">
      <div className="w-full max-w-screen-xl mx-auto">
        <div className="arc-signup-panel">
          <title>{SEO_TITLE.SIGN_UP}</title>
          <FormContainer withBackground={false}>
            <FormTitle title="Sign up" subtitle="Sign up to ArcanaVerse" />
            <div className="arc-account-fields">
              {Username()}
              {Email()}
              {Password()}
              {ConfirmPassword()}
              {error && (
                <p role="alert" className="arc-account-error">
                  {error.message}
                </p>
              )}
              {SignUpButton()}
              {IHaveAnAccountButton()}
            </div>
          </FormContainer>
        </div>
      </div>
    </div>
  );

  function Username() {
    return (
      <div>
        <TextField
          id="username"
          label="Name"
          placeholder="Please enter your name"
          name="username"
          size="lg"
          onChange={handleNameChange}
          onBlur={(e) => {
            if (!e.value) {
              setUsernameErrorMsg('User name is required');
            } else if (e.value.length < 6) {
              setUsernameErrorMsg('User name must be at least 6 characters');
            } else {
              setUsernameErrorMsg(null);
            }
          }}
          onFocus={() => setUsernameErrorMsg(null)}
          errorMessage={usernameErrorMsg}
          value={username}
        />
      </div>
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
          placeholder="Please create your password"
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

  function ConfirmPassword() {
    return (
      <div>
        <TextField
          id="confirmPassword"
          label="Confirm Password"
          placeholder="Please confirm your password"
          name="confirmPassword"
          size="lg"
          type="password"
          onChange={(e) => setConfirmPassword(e.value)}
          onBlur={(e) => {
            if (!e.value) {
              setConfirmPasswordErrorMsg('Confirm password is required');
            } else if (e.value !== password) {
              setConfirmPasswordErrorMsg('Passwords do not match');
            } else {
              setConfirmPasswordErrorMsg(null);
            }
          }}
          onFocus={() => setConfirmPasswordErrorMsg(null)}
          errorMessage={confirmPasswordErrorMsg}
          value={confirmPassword}
        />
      </div>
    );
  }

  function SignUpButton() {
    return (
      <Button
        text="Continue"
        name="edit-button"
        onClick={() => handleSignUpWithEmail(username, email, password)}
        size="lg"
        color="red"
        disabled={isDisabled}
      />
    );
  }

  function IHaveAnAccountButton() {
    return (
      <Button
        text="I already have an account"
        size="lg"
        color="transparent"
        onClick={() => navigate('/')}
      />
    );
  }
};

export default SignUp;
