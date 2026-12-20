import { useState, useCallback } from 'react';

export default function useCardSelection(maxCards = 3) {
  const [selectedCardsID, setSelectedCardsID] = useState([]);
  const isSelectDisabled = selectedCardsID.length >= maxCards;
  const handleCardSelect = useCallback(
    (id) => {
      setSelectedCardsID((previous) => {
        if (previous.length >= maxCards || previous.includes(id))
          return previous;
        return [...previous, id];
      });
    },
    [maxCards],
  );
  const isCardDisabled = useCallback(
    (id) => isSelectDisabled && !selectedCardsID.includes(id),
    [isSelectDisabled, selectedCardsID],
  );
  const resetSelection = useCallback(() => setSelectedCardsID([]), []);
  return {
    selectedCardsID,
    isSelectDisabled,
    handleCardSelect,
    isCardDisabled,
    resetSelection,
  };
}
