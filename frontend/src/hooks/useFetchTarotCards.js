import { useState, useEffect } from 'react';
import { tarotCardService } from '../utils/apiClient';

export default function useFetchTarotCards(limit = 5) {
  const [cards, setCards] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const rows = await tarotCardService.fetchRandomCards(
          limit,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const ids = new Set(rows.map((card) => card.id).filter(Boolean));
        // A reading requires three real, distinct IDs from the server.
        if (ids.size < 3 || ids.size !== rows.length)
          throw new Error('Incomplete deck');
        setCards(rows);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('failed');
      }
    }
    load();
    return () => controller.abort();
  }, [limit, attempt]);

  function retry() {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }
  return { cards, status, retry };
}
