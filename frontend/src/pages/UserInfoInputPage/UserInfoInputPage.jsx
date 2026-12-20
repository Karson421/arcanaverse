import { useContext, useEffect, useState } from 'react';
import { AppContext } from '$/context/AppContextProvider';
import { API_CONFIG } from '$/constants/config';
import apiClient from '$/utils/apiClient';
import { Link } from 'react-router-dom';
import UserDetailsForm from '$/components/UserDetailsForm';
import { SEO_TITLE } from '$/constants/seo';
import '../../components/LoginForm/AccountForms.css';

export default function UserInfoInputPage() {
  const { userProfile, setUserProfile } = useContext(AppContext);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // A new tab shares the login cookie but starts with empty session storage.
  useEffect(() => {
    if (userProfile?.id) return;
    const controller = new AbortController();
    apiClient
      .get(API_CONFIG.ENDPOINTS.USER_ME, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data?.id) setUserProfile(data);
        else setFailed(true);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [userProfile?.id, setUserProfile, attempt]);

  return (
    <main className="arc-profile">
      <title>{SEO_TITLE.PROFILE}</title>
      <Link to="/home">← Back to readings</Link>
      <h1>Your fortune profile</h1>
      {userProfile?.id ? (
        <UserDetailsForm />
      ) : failed ? (
        <div role="alert" className="arc-profile-load-error">
          <p>We couldn’t load your profile.</p>
          <button
            type="button"
            className="arc-retry-button"
            onClick={() => {
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <p role="status">Loading your profile…</p>
      )}
    </main>
  );
}
