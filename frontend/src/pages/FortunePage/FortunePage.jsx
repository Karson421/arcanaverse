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
import useImageReady, { usePreloadImages } from '../../hooks/useImageReady';
import { markdownToHtml, createMarkup } from '../../utils/markdownUtils';

// Served from the app itself instead of S3, so it is ready on a cold cache.
export const CARD_BACK_IMAGE = `${import.meta.env.BASE_URL}defaultBackCard.png`;
const FRONT_FALLBACK = `${import.meta.env.BASE_URL}defaultFrontCard.png`;

/**
 * Splits a streamed markdown reading into a summary section followed by
 * one section per card heading.
 */
function splitReadingSections(text) {
  const sections = [];
  let current = { title: '', lines: [] };
  for (const line of text.split('\n')) {
    const match = /^\s{0,3}#{1,3}\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) {
      if (current.title || current.lines.join('').trim())
        sections.push(current);
      current = { title: match[1], lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.title || current.lines.join('').trim()) sections.push(current);
  return sections;
}

const isSummarySection = (section) =>
  !section.title ||
  /summary|overall|answer|总结|总览|总述|结论/i.test(section.title);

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
  const writing = active || length < readingText.length;
  const sections = splitReadingSections(visible);
  const summaryFirst = sections.length > 0 && isSummarySection(sections[0]);

  return (
    <div className={`interpretation-box ${writing ? 'is-streaming' : ''}`}>
      <header className="interpretation-header">
        <span className="interpretation-kicker">✦ The Reading ✦</span>
        <h2 className="interpretation-title">What the cards say</h2>
      </header>
      <div className={`interpretation-text ${writing ? 'is-writing' : ''}`}>
        {sections.map((section, index) => {
          const summary = index === 0 && summaryFirst;
          const body = markdownToHtml(section.lines.join('\n').trim());
          const cardNumber = summaryFirst ? index : index + 1;
          return (
            <section
              key={`${section.title || 'reading'}-${index}`}
              className={`reading-section ${summary ? 'reading-summary' : 'reading-card'}`}
            >
              {summary ? (
                <span className="reading-summary-kicker">The short answer</span>
              ) : null}
              {section.title ? (
                <div className="reading-section-head">
                  {!summary && (
                    <span className="reading-card-index" aria-hidden="true">
                      {cardNumber}
                    </span>
                  )}
                  <h3 className="reading-section-title">{section.title}</h3>
                </div>
              ) : null}
              {body ? (
                <div
                  className="reading-section-body markdown-content"
                  dangerouslySetInnerHTML={createMarkup(body)}
                />
              ) : null}
            </section>
          );
        })}
      </div>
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
        text="Start a new reading"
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
  const [openId, setOpenId] = useState(null);
  const current = cards?.find((card) => card.id === openId);
  return (
    <div className="reading-spread">
      <div className="selected-cards-display">
        {cards?.map((card) => (
          <div key={card.id}>
            <button
              type="button"
              className="spread-card"
              aria-label={card.name}
              aria-expanded={card.id === openId}
              aria-controls="spread-note"
              onClick={() => setOpenId(card.id === openId ? null : card.id)}
            >
              <Card
                backImage={CARD_BACK_IMAGE}
                frontImage={card.imageSource || FRONT_FALLBACK}
                isShowFront={true}
                name={card.name}
              />
            </button>
          </div>
        ))}
      </div>
      <p className="spread-hint">Select a card to explore its meaning.</p>
      <div id="spread-note" aria-live="polite">
        {current && (
          <>
            <h2>{current.name}</h2>
            <p>{cardNote(current)}</p>
          </>
        )}
      </div>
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
                backImage={CARD_BACK_IMAGE}
                frontImage={
                  shown?.imageSource || slot.imageSource || FRONT_FALLBACK
                }
                isShowFront={!!shown}
                name={shown?.name || ''}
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
            'Your spread is complete — the oracle is reading…',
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
  const [settled, setSettled] = useState(false);
  const titleRef = useRef(null);
  useEffect(() => {
    // Move focus (and the viewport) to the start of the reading once, when
    // the results appear. Streaming updates never move the page.
    titleRef.current?.focus({ preventScroll: false });
  }, []);
  useEffect(() => {
    if (isLoading) {
      setSettled(false);
      return;
    }
    if (!hasText || error) return;
    const timer = setTimeout(() => setSettled(true), 2000);
    return () => clearTimeout(timer);
  }, [isLoading, hasText, error]);
  const showPrelude = isLoading || (hasText && !settled && !error);
  return (
    <div className="results-container">
      <h1 tabIndex={-1} className="reading-title" ref={titleRef}>
        Your ArcanaVerse Reading
      </h1>

      <Box className="reading-subtitle-wrapper">
        <p className="reading-subtitle-text">
          {isLoading
            ? 'Take a moment with your cards.'
            : 'Three perspectives on your question.'}
        </p>
      </Box>

      <SelectedCardsDisplay cards={userChosenCards} />

      {showPrelude && <ReadingPrelude cards={userChosenCards} />}
      {!isLoading && hasText && (settled || Boolean(error)) && (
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
    streamLoading,
    streamError,
    streamingText,
    isStreaming,
    startFortuneStream,
    cleanupStream,
    userChosenCards,
    readingResult,
    resetReading,
  } = useContext(AppContext);
  const { cards, status, retry } = useFetchTarotCards(5);
  const { selectedCardsID, handleCardSelect } = useCardSelection(3);
  const [restored] = useState(() =>
    userChosenCards?.length === 3
      ? { cards: userChosenCards, text: readingResult }
      : null,
  );
  const spread = restored?.cards ?? cards.slice(0, 3);
  const cardBackReady = useImageReady(CARD_BACK_IMAGE);
  // Warm the drawn cards' fronts while the visitor studies the backs.
  usePreloadImages(spread.map((card) => card.imageSource));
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
    if (restored) {
      // The page was reloaded mid-reading: the cards survived but no text
      // was saved yet, so ask the oracle again for the same spread.
      if (!restored.text) {
        clearReadingResult();
        startFortuneStream(request.current);
      }
      return;
    }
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
      : 2000;
    const timer = setTimeout(() => setShowResults(true), delay);
    return () => clearTimeout(timer);
  }, [selectedCardsID.length]);

  function newReading() {
    resetReading();
    navigate('/', { replace: true });
  }

  if (!hasQuestion)
    return (
      <div className="selection-container selection-empty">
        <h1 className="selection-title">No reading in progress</h1>
        <p className="selection-empty-text">
          Choose a theme or ask a question to draw a fresh spread.
        </p>
        <NewReadingButton onClick={newReading} />
      </div>
    );
  if (showResults || restored)
    return (
      <ResultsDisplay
        readingResult={
          restored && restored.text && !retrying ? restored.text : streamingText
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
  if (status === 'loading' || !cardBackReady)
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
