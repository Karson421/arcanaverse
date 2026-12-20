import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { cardNote } from '../../utils/cardNote';

export default function ReadingPrelude({ cards }) {
  const [position, setPosition] = useState(0);
  const [paused, setPaused] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (paused || position >= cards.length - 1) return;
    const timer = setTimeout(() => setPosition((i) => i + 1), 5200);
    return () => clearTimeout(timer);
  }, [paused, position, cards.length]);
  const card = cards[position];
  return (
    <section className="reading-prelude" aria-label="Card reflections">
      <div className="prelude-label" role="status">
        <span aria-hidden="true">✦</span> Reading your spread
      </div>
      <div key={card.id} className="prelude-note">
        <h2>{card.name}</h2>
        <p>{cardNote(card)}</p>
      </div>
      <div className="prelude-pages">
        {cards.map((item, i) => (
          <button
            type="button"
            key={item.id}
            onClick={() => {
              setPaused(true);
              setPosition(i);
            }}
            aria-label={'Reflect on ' + item.name}
            aria-pressed={i === position}
          >
            {['I', 'II', 'III'][i]}
          </button>
        ))}
      </div>
    </section>
  );
}
ReadingPrelude.propTypes = { cards: PropTypes.array.isRequired };
