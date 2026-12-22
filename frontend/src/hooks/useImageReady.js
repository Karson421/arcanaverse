import { useEffect, useState } from 'react';

// Resolves after the browser has loaded and decoded the image, so it can be
// painted in the first frame instead of appearing progressively.
function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    const finish = () => resolve(true);
    image.onload = () => {
      if (typeof image.decode === 'function') {
        image.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    // A failed image must not trap the screen on a loading state.
    image.onerror = finish;
    image.src = src;
  });
}

export default function useImageReady(src) {
  const [ready, setReady] = useState(!src);
  useEffect(() => {
    if (!src) {
      setReady(true);
      return undefined;
    }
    let active = true;
    loadImage(src).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [src]);
  return ready;
}

// Warms the HTTP cache for images that will be revealed later.
export function usePreloadImages(sources) {
  const key = sources.filter(Boolean).join('|');
  useEffect(() => {
    if (!key) return undefined;
    const images = key.split('|').map((src) => {
      const image = new Image();
      image.src = src;
      return image;
    });
    return () => images.forEach((image) => (image.onload = null));
  }, [key]);
}
