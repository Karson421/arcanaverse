import { Button, Fieldset, TextField, SelectList } from 'gestalt';

import { useState, useContext, useEffect } from 'react';
import apiClient from '$/utils/apiClient';
import PropTypes from 'prop-types';

import NationalityInputBox from '$/components/NationalityInputBox';
import { useNavigate } from 'react-router-dom';
import { AppContext } from '../../context/AppContextProvider';
import { API_CONFIG } from '../../constants/config';
import { COUNTRY_LIST } from '../../constants/nationality';

function UserDetailsForm() {
  const { userProfile, setUserProfile } = useContext(AppContext);

  /**
   * options {label: string, value: string}[]
   * @type {Array<{label: string, value: string}>}
   * https://gestalt.pinterest.systems/web/selectlist#SelectList.OptionProps
   */
  const GENDER_OPTIONS = [
    { label: 'Female', value: '0' },
    { label: 'Male', value: '1' },
    { label: 'Other', value: '-1' },
  ];

  const [FNErrorMessage, setFNErrorMessage] = useState('');
  const [DOBErrorMessage, setDOBErrorMessage] = useState('');
  const [residenceErrorMessage, setResidenceErrorMessage] = useState('');
  const [POBErrorMessage, setPOBErrorMessage] = useState('');

  const [FNValue, setFNValue] = useState('');
  const [DOBValue, setDOBValue] = useState('');
  const [genderValue, setGenderValue] = useState(null);
  const [residenceValue, setResidenceValue] = useState(null);
  const [POBValue, setPOBValue] = useState(null);
  const [saving, setSaving] = useState(false);
  const [requestErrorMessage, setRequestErrorMessage] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    setFNValue(userProfile?.displayName ?? '');
    setDOBValue(userProfile?.dateOfBirth?.slice(0, 10) ?? '');
    setGenderValue(userProfile?.gender?.toString() ?? null);
    setResidenceValue(
      COUNTRY_LIST.find(
        ({ label }) => label === userProfile?.residenceCountry,
      ) || null,
    );
    setPOBValue(
      COUNTRY_LIST.find(({ label }) => label === userProfile?.bornCountry) ||
        null,
    );
  }, [userProfile]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;
    const name = FNValue.trim();
    setFNErrorMessage(name ? '' : 'Enter your name.');
    setDOBErrorMessage(DOBValue ? '' : 'Select your date of birth.');
    setResidenceErrorMessage(
      residenceValue ? '' : 'Choose a country from the list.',
    );
    setPOBErrorMessage(POBValue ? '' : 'Choose a country from the list.');
    setRequestErrorMessage(
      genderValue == null || genderValue === '' ? 'Choose a gender.' : '',
    );
    if (
      !name ||
      !DOBValue ||
      !residenceValue ||
      !POBValue ||
      genderValue == null ||
      genderValue === ''
    )
      return;
    if (!userProfile?.id) {
      setRequestErrorMessage(
        'Your session is missing. Return to the home page and sign in again.',
      );
      return;
    }
    const requestBody = {
      email: userProfile.email,
      displayName: name,
      dateOfBirth: DOBValue + 'T00:00:00Z',
      gender: Number(genderValue),
      residenceCountry: residenceValue.label,
      bornCountry: POBValue.label,
    };
    setSaving(true);
    try {
      await apiClient.put(
        API_CONFIG.ENDPOINTS.USER + '/' + userProfile.id,
        requestBody,
      );
      setUserProfile({ ...userProfile, ...requestBody });
      navigate('/home');
    } catch {
      setRequestErrorMessage(
        'Your changes couldn’t be saved. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  function handleNameChange(event) {
    const { value } = event;

    if (value.length > 50) {
      setFNErrorMessage('Name should not exceed 50 characters');
      return;
    } else {
      setFNErrorMessage('');
    }
    setRequestErrorMessage('');
    setFNValue(value);
  }

  function handleGenderChange({ value }) {
    setGenderValue(value);
    setRequestErrorMessage('');
  }

  ErrorMessage.propTypes = {
    message: PropTypes.string,
  };

  return (
    <form onSubmit={handleSubmit} className="min-w-0 w-full max-w-[600px]">
      <p className="text-sm text-gray-600 mb-4">
        Readings use your profile, question and cards. These details are sent to
        the AI provider. You can use a nickname and sample details.
      </p>
      <Fieldset legend="type your details" legendDisplay="hidden">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 min-w-0">{UserName()}</div>
            <div className="flex-1 min-w-0">{Gender()}</div>
            <div className="flex-1 min-w-0">{DateOfBirth()}</div>
          </div>

          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 min-w-0">
              <PlaceOfBirth />
            </div>
            <div className="flex-1 min-w-0">
              <Residency />
            </div>
          </div>
          <ErrorMessage message={requestErrorMessage} />
          {ProceedButton()}
        </div>
      </Fieldset>
    </form>
  );

  function UserName() {
    return (
      <TextField
        id="UserName"
        label="Name"
        placeholder="Please enter your user name"
        name="username"
        size="lg"
        onChange={handleNameChange}
        onBlur={() => {
          setFNErrorMessage('');
        }}
        errorMessage={FNErrorMessage}
        value={FNValue}
      />
    );
  }

  /* A date picker for the date of birth */
  function DateOfBirth() {
    return (
      <label className="arc-birth">
        Date of birth
        <input
          type="date"
          name="birthday"
          value={DOBValue}
          required
          max={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 10)}
          onChange={(event) => {
            setDOBValue(event.target.value);
            setDOBErrorMessage('');
            setRequestErrorMessage('');
          }}
        />
        {DOBErrorMessage && (
          <span role="alert" className="arc-field-error">
            {DOBErrorMessage}
          </span>
        )}
      </label>
    );
  }

  /* A gender option box */
  function Gender() {
    return (
      <SelectList
        id="gender"
        label="Gender"
        placeholder="Please select"
        size="lg"
        onChange={handleGenderChange}
        value={genderValue}
      >
        {GENDER_OPTIONS.map(({ label, value }) => (
          <SelectList.Option key={value} value={value} label={label} />
        ))}
      </SelectList>
    );
  }

  function PlaceOfBirth() {
    return (
      <NationalityInputBox
        id="birth-country"
        name="birth-country"
        label="Country of birth"
        placeholder="Please type and select"
        selected={POBValue}
        setSelected={setPOBValue}
        errorMessage={POBErrorMessage}
        setErrorMessage={setPOBErrorMessage}
      />
    );
  }

  function Residency() {
    return (
      <NationalityInputBox
        id="residency"
        name="residency"
        label="Country of residence"
        placeholder="Please type and select"
        selected={residenceValue}
        setSelected={setResidenceValue}
        errorMessage={residenceErrorMessage}
        setErrorMessage={setResidenceErrorMessage}
      />
    );
  }

  function ErrorMessage({ message }) {
    return (
      <div className="flex flex-col gap-4">
        {message && (
          <div role="alert" className="arc-form-error">
            {message}
          </div>
        )}
      </div>
    );
  }

  function ProceedButton() {
    return (
      <Button
        text={saving ? 'Saving…' : 'Save and continue'}
        disabled={saving}
        type="submit"
        name="edit-button"
        size="lg"
        color="red"
      />
    );
  }
}

export default UserDetailsForm;
