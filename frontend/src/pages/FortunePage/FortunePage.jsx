import { cardNote } from '../../utils/cardNote';
import Card from '../../components/Card/Card';
import './FortunePage.css';
import { useNavigate } from 'react-router-dom';
import { Button, Box } from 'gestalt';
import React, { useState, useContext, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import LoadingAnimation from '../../components/LoadingAnimation/LoadingAnimation';
import ReadingPrelude from './ReadingPrelude';
import { AppContext } from '../../context/AppContextProvider';
import useCardSelection from '../../hooks/useCardSelection';
import useFetchTarotCards from '../../hooks/useFetchTarotCards';
import { markdownToHtml, createMarkup } from '../../utils/markdownUtils';

/**
 * Displays reading interpretation with markdown formatting
 */
const ReadingInterpretationDisplay = ({ readingText, active }) => {
  // Catch up in a short burst even when a proxy delivers the whole answer at once.
  const [length, setLength] = useState(0);
  const latest = useRef(readingText.length);
  const lengthRef = useRef(0);
  const timer = useRef(null);
  useEffect(() => {
    latest.current = readingText.length;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setLength(readingText.length);
      return;
    }
    if (timer.current) return;
    function tick() {
      const gap = latest.current - lengthRef.current;
      lengthRef.current =
        gap <= 8 ? latest.current : lengthRef.current + Math.ceil(gap / 4);
      setLength(lengthRef.current);
      timer.current =
        lengthRef.current < latest.current ? setTimeout(tick, 32) : null;
    }
    tick();
  }, [readingText]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      timer.current = null;
    },
    [],
  );
  const visible = readingText.slice(0, length).replace(/[\uD800-\uDBFF]$/, '');
  // Convert markdown text to HTML
  const htmlContent = markdownToHtml(visible);

  return (
    <div className="interpretation-box">
      <h2 className="interpretation-title">✦ Interpretation ✦</h2>
      <div
        className={`interpretation-text markdown-content ${active || length < readingText.length ? 'is-writing' : ''}`}
        dangerouslySetInnerHTML={createMarkup(htmlContent)}
      />
    </div>
  );
};

ReadingInterpretationDisplay.propTypes = {
  readingText: PropTypes.string.isRequired,
  active: PropTypes.bool,
};

/**
 * Button to start a new reading
 */
const NewReadingButton = ({ onClick }) => {
  return (
    <Box marginTop={2} display="flex" justifyContent="center">
      <Button
        text="Reveal Another Reading"
        name="edit-button"
        onClick={onClick}
        size="lg"
        color="red"
      />
    </Box>
  );
};

NewReadingButton.propTypes = {
  onClick: PropTypes.func.isRequired,
};

/**
 * Displays the cards selected for the reading
 */
const SelectedCardsDisplay = ({ cards }) => {
  return (
    <div className="selected-cards-display">
      {cards?.map((card) => (
        <div key={card.id}>
          <Card
            backImage="/defaultBackCard.png"
            frontImage={card.imageSource || '/defaultFrontCard.png'}
            isShowFront={true}
            name={card.name}
            description={cardNote(card)}
          />
        </div>
      ))}
    </div>
  );
};

SelectedCardsDisplay.propTypes = {
  cards: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
      name: PropTypes.string,
      description: PropTypes.string,
      imageSource: PropTypes.string,
    }),
  ),
};

/**
 * Displays the card selection interface
 */
// Positions are reveal controls. The API shuffled the deck once for this reading.
function RevealSpread({ cards, selected, reveal }) {
  return (
    <div className="selection-container">
      <h1 className="selection-title">Reveal your three cards</h1>
      <div className="card-container">
        {cards.map((slot, index) => {
          const order = selected.indexOf(slot.id);
          const shown = order >= 0 ? cards[order] : null;
          return (
            <button
              key={slot.id}
              type="button"
              className="card-wrapper"
              disabled={!!shown || selected.length === 3}
              aria-pressed={!!shown}
              aria-label={shown ? shown.name : 'Reveal card ' + (index + 1)}
              onClick={() => reveal(slot.id)}
            >
              <Card
                backImage="/defaultBackCard.png"
                frontImage={shown?.imageSource || '/defaultBackCard.png'}
                isShowFront={!!shown}
                name={shown?.name || ''}
                description={shown ? cardNote(shown) : ''}
                cardNumber={shown ? order + 1 : undefined}
              />
            </button>
          );
        })}
      </div>
      <div className="spread-counter" role="status">
        <span aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <i key={i} className={selected.length > i ? 'lit' : ''}>
              ✦
            </i>
          ))}
        </span>
        {
          [
            'Your spread is ready. Tap any card to begin.',
            'Reveal the second card.',
            'One last card.',
            'Your spread',
          ][selected.length]
        }
      </div>
    </div>
  );
}
RevealSpread.propTypes = {
  cards: PropTypes.array.isRequired,
  selected: PropTypes.array.isRequired,
  reveal: PropTypes.func.isRequired,
};

const ResultsDisplay = ({
  readingResult,
  userChosenCards,
  onNewReading,
  onRetry,
  active,
  isLoading,
  error,
}) => {
  const hasText = Boolean(readingResult && readingResult.trim());
  return (
    <div className="results-container">
      <h1 tabIndex={-1} className="reading-title">
        {' '}
        Your ArcanaVerse Reading{' '}
      </h1>

      <Box className="reading-subtitle-wrapper">
        <p className="reading-subtitle-text">
          {isLoading
            ? 'Take a moment with your cards.'
            : 'Three perspectives on your question.'}
        </p>
      </Box>

      <SelectedCardsDisplay cards={userChosenCards} />

      {isLoading && <ReadingPrelude cards={userChosenCards} />}
      {!isLoading && hasText && (
        <ReadingInterpretationDisplay
          active={active}
          readingText={readingResult}
        />
      )}

      {!isLoading && error && (
        <div className="reading-error" role="alert">
          <p className="reading-error-title">The reading was interrupted</p>
          <p className="reading-error-text">{error}</p>
          <button
            type="button"
            className="reading-retry-button"
            onClick={onRetry}
          >
            Try the reading again
          </button>
        </div>
      )}

      {!isLoading && !error && !hasText && (
        <div className="reading-error" role="alert">
          <p className="reading-error-title">No answer received</p>
          <p className="reading-error-text">
            The cards are ready but the oracle did not answer. Please try again.
          </p>
          <button
            type="button"
            className="reading-retry-button"
            onClick={onRetry}
          >
            Try the reading again
          </button>
        </div>
      )}

      <NewReadingButton onClick={onNewReading} />
    </div>
  );
};

ResultsDisplay.propTypes = {
  readingResult: PropTypes.string.isRequired,
  userChosenCards: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
      name: PropTypes.string,
      description: PropTypes.string,
      imageSource: PropTypes.string,
    }),
  ),
  onNewReading: PropTypes.func.isRequired,
  onRetry: PropTypes.func.isRequired,
  active: PropTypes.bool,
  isLoading: PropTypes.bool,
  error: PropTypes.string,
};

/**
 * Main FortunePage component
 */
const FortunePage = () => {
  const navigate = useNavigate();
  const [showResults, setShowResults] = useState(false);
  const request = useRef(null);
  const {
    saveUserChosenCards,
    userChosenTheme,
    userPrompt,
    clearReadingResult,
    clearQuestionAndTheme,
    streamLoading,
    streamError,
    streamingText,
    isStreaming,
    startFortuneStream,
    cleanupStream,
    userChosenCards,
    readingResult,
  } = useContext(AppContext);
  const { cards, status, retry } = useFetchTarotCards(5);
  const { selectedCardsID, handleCardSelect } = useCardSelection(3);
  const [restored] = useState(() =>
    userChosenCards?.length === 3
      ? { cards: userChosenCards, text: readingResult }
      : null,
  );
  const spread = restored?.cards ?? cards.slice(0, 3);
  const [retrying, setRetrying] = useState(false);
  const hasQuestion = Boolean(userPrompt?.trim() || userChosenTheme?.id);

  useEffect(() => {
    if (!hasQuestion || request.current || (!restored && status !== 'ready'))
      return;
    request.current = {
      cardIds: spread.map((card) => card.id),
      question: userPrompt || '',
      themeId: userChosenTheme?.id || null,
    };
    if (restored) return;
    clearReadingResult();
    saveUserChosenCards(spread);
    startFortuneStream(request.current);
  }, [
    cards,
    status,
    restored,
    spread,
    userPrompt,
    userChosenTheme,
    hasQuestion,
    startFortuneStream,
    clearReadingResult,
    saveUserChosenCards,
  ]);

  useEffect(() => () => cleanupStream(), [cleanupStream]);
  useEffect(() => {
    if (selectedCardsID.length !== 3) return;
    const delay = window.matchMedia?.('(prefers-reduced-motion: reduce)')
      .matches
      ? 0
      : 650;
    const timer = setTimeout(() => setShowResults(true), delay);
    return () => clearTimeout(timer);
  }, [selectedCardsID.length]);

  useEffect(() => {
    if (showResults || restored)
      document.querySelector('.reading-title')?.focus();
  }, [showResults, restored]);

  function newReading() {
    cleanupStream();
    clearQuestionAndTheme();
    clearReadingResult();
    saveUserChosenCards(null);
    navigate('/', { replace: true });
  }

  if (!hasQuestion)
    return (
      <div className="selection-container">
        <NewReadingButton onClick={newReading} />
      </div>
    );
  if (showResults || restored)
    return (
      <ResultsDisplay
        readingResult={
          restored && !retrying ? restored.text || '' : streamingText
        }
        userChosenCards={spread}
        onNewReading={newReading}
        onRetry={() => {
          if (request.current) {
            setRetrying(true);
            startFortuneStream(request.current);
          }
        }}
        active={isStreaming}
        isLoading={streamLoading}
        error={streamError}
      />
    );
  if (status === 'failed')
    return (
      <div className="selection-container">
        <div className="reading-error" role="alert">
          <h1 className="reading-error-title">The cards couldn’t load</h1>
          <button
            type="button"
            className="reading-retry-button"
            onClick={retry}
          >
            Reload cards
          </button>
        </div>
      </div>
    );
  if (status === 'loading')
    return (
      <div className="selection-container">
        <LoadingAnimation />
      </div>
    );
  return (
    <RevealSpread
      cards={cards}
      selected={selectedCardsID}
      reveal={handleCardSelect}
    />
  );
};
export default FortunePage;
