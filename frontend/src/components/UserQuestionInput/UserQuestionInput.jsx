import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState, useContext } from 'react';
import { AppContext } from '../../context/AppContextProvider';
import './UserQuestionInput.css';

function UserQuestionInput() {
  const { saveUserPrompt, clearQuestionAndTheme, saveUserChosenCards } =
    useContext(AppContext);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [shuffling, setShuffling] = useState(false);
  const field = useRef(null);
  const shuffleTimer = useRef(null);
  const navigate = useNavigate();

  useEffect(() => () => clearTimeout(shuffleTimer.current), []);

  function submit(event) {
    event.preventDefault();
    if (shuffling || shuffleTimer.current) return;
    const prompt = input.trim();
    const length = Array.from(prompt).length;
    const compactScript = /[぀-ヿ㐀-鿿]/u.test(prompt);
    if (
      compactScript
        ? length < 4
        : length < 10 || prompt.split(/\s+/u).length < 4
    ) {
      setError(
        compactScript
          ? 'Please describe your question in at least four characters.'
          : 'Add a little detail. Use at least four words and ten characters.',
      );
      field.current.focus();
      return;
    }
    clearQuestionAndTheme();
    saveUserChosenCards(null);
    setShuffling(true);
    shuffleTimer.current = setTimeout(() => {
      saveUserPrompt(prompt);
      navigate('/fortune');
    }, 1700);
  }

  if (shuffling) {
    return (
      <div className="arc-shuffle" role="status" aria-live="polite">
        <div className="arc-shuffle-deck" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <h2 className="title">Shuffling the deck…</h2>
        <p>Take a slow breath while the cards find you.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <h2 className="title">
        <label htmlFor="text-area-user-prompt">What answer do you seek?</label>
      </h2>
      <div className="arc-prompt">
        <textarea
          id="text-area-user-prompt"
          ref={field}
          rows={2}
          maxLength={280}
          placeholder="What should I focus on this week?"
          aria-invalid={!!error}
          aria-describedby={error ? 'prompt-error' : undefined}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing &&
              e.keyCode !== 229
            )
              submit(e);
          }}
        />
        <div className="arc-prompt-actions">
          <span>{Array.from(input).length} / 280</span>
          <button type="submit">
            Draw cards <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
      {error && (
        <p id="prompt-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
export default UserQuestionInput;
