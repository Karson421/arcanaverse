import { renderHook, waitFor } from '@testing-library/react';
import useImageReady, { usePreloadImages } from './useImageReady';

class FakeImage {
  static instances = [];
  constructor() {
    this.decode = vi.fn(() => Promise.resolve());
    FakeImage.instances.push(this);
  }
  load() {
    this.onload?.();
  }
  fail() {
    this.onerror?.();
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  FakeImage.instances = [];
});

it('waits for the image to load and decode before reporting ready', async () => {
  vi.stubGlobal('Image', FakeImage);
  const { result } = renderHook(() => useImageReady('/deck-back.png'));
  expect(result.current).toBe(false);
  expect(FakeImage.instances[0].src).toBe('/deck-back.png');
  FakeImage.instances[0].load();
  await waitFor(() => expect(result.current).toBe(true));
  expect(FakeImage.instances[0].decode).toHaveBeenCalled();
});

it('releases the screen when the image cannot be loaded', async () => {
  vi.stubGlobal('Image', FakeImage);
  const { result } = renderHook(() => useImageReady('/missing.png'));
  FakeImage.instances[0].fail();
  await waitFor(() => expect(result.current).toBe(true));
});

it('starts loading front images ahead of time', () => {
  vi.stubGlobal('Image', FakeImage);
  renderHook(() => usePreloadImages(['/one.png', '/two.png']));
  expect(FakeImage.instances.map((image) => image.src)).toEqual([
    '/one.png',
    '/two.png',
  ]);
});
