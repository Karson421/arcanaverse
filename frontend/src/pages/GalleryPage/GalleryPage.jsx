import { useEffect, useRef, useState } from 'react';
import { API_CONFIG } from '$/constants/config';
import apiClient from '$/utils/apiClient';
import { cardNote } from '../../utils/cardNote';
import './GalleryPage.css';

const PAGE_SIZE = 18;
const fallback = `${import.meta.env.BASE_URL}defaultBackCard.png`;

function GalleryPage() {
  const [cards, setCards] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    apiClient
      .get(API_CONFIG.ENDPOINTS.CARDS, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setCards(data);
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (selected && !dialog.current.open) dialog.current.showModal();
  }, [selected]);

  const matches = cards.filter(({ name }) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const visible = matches.slice(0, limit);

  const selectedIndex = matches.indexOf(selected);
  function move(delta) {
    const next = (selectedIndex + delta + matches.length) % matches.length;
    setSelected(matches[next]);
    setLimit((current) =>
      Math.max(current, Math.ceil((next + 1) / PAGE_SIZE) * PAGE_SIZE),
    );
    dialog.current.scrollTop = 0;
  }

  function loadFallback(event) {
    const image = event.currentTarget;
    if (image.getAttribute('src') !== fallback) image.src = fallback;
  }

  return (
    <main className="arc-gallery">
      <header className="arc-gallery-header">
        <h1>Card Gallery</h1>
        <p>Explore the tarot deck and discover the meaning behind each card.</p>
      </header>
      {status === 'loading' && <p role="status">Loading the deck…</p>}
      {status === 'error' && (
        <div role="alert" className="arc-gallery-status">
          <p>We couldn’t load the deck.</p>
          <button
            type="button"
            onClick={() => {
              setStatus('loading');
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
      {status === 'ready' && (
        <>
          <div className="arc-gallery-toolbar">
            <div className="arc-gallery-search">
              <label>
                Find a card
                <input
                  type="search"
                  placeholder="e.g. The Star"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setLimit(PAGE_SIZE);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && query) {
                      event.preventDefault();
                      setQuery('');
                      setLimit(PAGE_SIZE);
                    }
                  }}
                />
              </label>
              {query && (
                <button
                  type="button"
                  className="arc-gallery-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    setLimit(PAGE_SIZE);
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <p role="status">
              {visible.length} of {matches.length} cards
            </p>
          </div>
          {matches.length === 0 && (
            <div className="arc-gallery-status">
              <p>
                {query.trim()
                  ? 'No cards match that name.'
                  : 'No cards are available.'}
              </p>
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setLimit(PAGE_SIZE);
                  }}
                >
                  Clear search
                </button>
              )}
            </div>
          )}
          <ul className="arc-gallery-grid">
            {visible.map((card) => (
              <li key={card.id}>
                <button type="button" onClick={() => setSelected(card)}>
                  <img
                    src={card.imageSource || fallback}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={loadFallback}
                  />
                  <span>{card.name}</span>
                </button>
              </li>
            ))}
          </ul>
          {visible.length < matches.length && (
            <button
              className="arc-gallery-more"
              type="button"
              onClick={() => setLimit(limit + PAGE_SIZE)}
            >
              Show more cards
            </button>
          )}
        </>
      )}
      <dialog
        ref={dialog}
        className="arc-gallery-dialog"
        aria-labelledby="arc-card-title"
        onClose={() => setSelected(null)}
        onKeyDown={(e) => {
          if (e.altKey || e.metaKey || e.ctrlKey) return;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            move(e.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
      >
        {selected && (
          <>
            <div className="arc-card-nav">
              <button
                type="button"
                disabled={matches.length < 2}
                aria-label="Previous card"
                onClick={() => move(-1)}
              >
                ←
              </button>
              <span aria-live="polite">
                {selectedIndex + 1} / {matches.length}
              </span>
              <button
                type="button"
                disabled={matches.length < 2}
                aria-label="Next card"
                onClick={() => move(1)}
              >
                →
              </button>
              <form method="dialog">
                <button type="submit">Close</button>
              </form>
            </div>
            <div className="arc-card-detail">
              <img
                key={selected.id}
                src={selected.imageSource || fallback}
                alt={selected.name}
                onError={loadFallback}
              />
              <div aria-live="polite">
                <h2 id="arc-card-title">{selected.name}</h2>
                <p>{cardNote(selected)}</p>
              </div>
            </div>
          </>
        )}
      </dialog>
    </main>
  );
}

export default GalleryPage;
