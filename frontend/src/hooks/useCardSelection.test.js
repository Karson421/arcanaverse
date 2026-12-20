import { renderHook, act } from '@testing-library/react';
import useCardSelection from './useCardSelection';

it('keeps the first three distinct picks during rapid selections and can reset', () => {
  const { result } = renderHook(() => useCardSelection(3));
  act(() => ['a', 'a', 'b', 'c', 'd'].forEach(result.current.handleCardSelect));
  expect(result.current.selectedCardsID).toEqual(['a', 'b', 'c']);
  expect(result.current.isCardDisabled('d')).toBe(true);
  act(() => result.current.resetSelection());
  expect(result.current.selectedCardsID).toEqual([]);
  expect(result.current.isCardDisabled('d')).toBe(false);
});
