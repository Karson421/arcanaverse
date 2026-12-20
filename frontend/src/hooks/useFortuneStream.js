import { useState, useCallback, useRef, useEffect } from 'react';
import { API_CONFIG } from '../constants/config';
import { handleUnauthorized } from '../utils/apiClient';

/**
 * Custom hook for handling fortune streaming functionality
 * @param {Object} options - Options for the hook
 * @param {Function} options.onSaveResult - Function to save the result to persistent storage
 */
export function useFortuneStream({ onSaveResult }) {
  // State for streaming
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamError, setStreamError] = useState(null);
  const [streamLoading, setStreamLoading] = useState(false);

  // Refs for stream control
  const abortControllerRef = useRef(null);
  const timeoutRef = useRef(null);

  // Cleanup function for streams
  const cleanupStream = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      } catch (error) {
        console.warn('Error aborting controller:', error);
      }
    }

    setIsStreaming(false);
    setStreamLoading(false);
  }, []);

  // Cleanup on component unmount
  useEffect(() => {
    return () => {
      cleanupStream();
    };
  }, [cleanupStream]);

  // Function to start a fortune stream
  const startFortuneStream = useCallback(
    (requestBody, onComplete) => {
      // A second tap must not cancel a paid request and start another.
      if (abortControllerRef.current) return;

      console.log('Starting fortune stream');
      setIsStreaming(true);
      setStreamLoading(true);
      setStreamingText('');
      setStreamError(null);

      // Create new abort controller
      const abortController = new AbortController();
      let collected = '';
      abortControllerRef.current = abortController;

      const timeout = () => {
        if (abortController.signal.aborted) return;
        cleanupStream();
        setStreamError('Your reading timed out. Please try again.');
      };
      timeoutRef.current = setTimeout(timeout, 45000);

      // Start the actual stream
      fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.FORTUNES_STREAM}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        body: JSON.stringify(requestBody),
        credentials: 'include',
        signal: abortController.signal,
      })
        .then((response) => {
          if (response.status === 401) {
            // Session expired: run the shared logout/redirect flow instead of
            // leaving the user with a retry message that can never succeed.
            cleanupStream();
            setStreamError(null);
            handleUnauthorized();
            return;
          }
          if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
          }

          console.log('Stream connected successfully');

          // Process stream
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let receivedFirstData = false;

          function processStream() {
            return reader
              .read()
              .then(({ value, done }) => {
                if (abortController.signal.aborted) return;
                // Reset timeout on new data
                if (timeoutRef.current) {
                  clearTimeout(timeoutRef.current);
                  timeoutRef.current = setTimeout(timeout, 45000);
                }

                // Keep incomplete frames across network reads. Older API versions
                // send raw multiline Markdown, including unprefixed lines.
                buffer += decoder.decode(value, { stream: !done });
                buffer = buffer.replace(/\r\n/g, '\n');
                // JSON frames can be displayed immediately. Legacy Markdown
                // requires looking ahead to distinguish embedded blank lines.
                const separator =
                  done || buffer.startsWith('data: {')
                    ? /\n\n+(?=data:|$)/
                    : /\n\n+(?=data:)/;
                let match;
                while ((match = separator.exec(buffer))) {
                  const frame = buffer.slice(0, match.index);
                  buffer = buffer.slice(match.index + match[0].length);
                  if (!frame.startsWith('data:')) continue;
                  let text =
                    frame.slice(5).replace(/^ /, '') +
                    '\n'.repeat(match[0].length - 2);
                  if (text.startsWith('{')) {
                    try {
                      const data = JSON.parse(text);
                      if (data.type === 'error') {
                        setStreamingText(collected);
                        cleanupStream();
                        setStreamError(
                          'The reading was interrupted. Please try again.',
                        );
                        return;
                      }
                      if (data.type === 'complete') {
                        completeStream();
                        return;
                      }
                      if (typeof data.content === 'string') text = data.content;
                    } catch {
                      // Literal Markdown may also start with a brace.
                    }
                  }
                  collected += text;
                }
                if (collected.trim() && !receivedFirstData) {
                  setStreamLoading(false);
                  receivedFirstData = true;
                }
                setStreamingText(collected);
                if (done) {
                  completeStream();
                  return;
                }

                return processStream();
              })
              .catch((error) => {
                if (error.name === 'AbortError') {
                  console.log('Stream read aborted');
                } else {
                  if (!abortController.signal.aborted) {
                    cleanupStream();
                    setStreamError(
                      'The connection was interrupted. Please try again.',
                    );
                  }
                }
              });
          }

          return processStream();
        })
        .catch((error) => {
          if (abortController.signal.aborted) return;
          cleanupStream();
          setStreamError(
            error.message.includes('429')
              ? 'Daily limit reached. Email sunkarson@muse.ai to request additional readings.'
              : error.message.includes('503')
                ? 'The oracle is unavailable right now. Please try again shortly.'
                : 'Could not complete your reading. Please try again.',
          );
        });

      function completeStream() {
        if (abortController.signal.aborted) return;
        if (!collected.trim()) {
          cleanupStream();
          setStreamError('No answer received. Please try again.');
          return;
        }
        abortControllerRef.current = null;
        const finalText = collected;
        // A proxy can deliver the last content and completion frames together.
        setStreamingText(finalText);
        setIsStreaming(false);
        setStreamLoading(false);

        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }

        // Save to persistent state if provided
        if (onSaveResult) {
          onSaveResult(finalText);
        }

        // Callback if provided
        if (onComplete) {
          onComplete(finalText);
        }
      }
    },
    [cleanupStream, onSaveResult],
  );

  // Clear streaming text
  const clearStreamingText = useCallback(() => {
    setStreamingText('');
  }, []);

  // Clear streaming error
  const clearStreamError = useCallback(() => {
    setStreamError(null);
  }, []);

  return {
    // State
    streamingText,
    isStreaming,
    streamLoading,
    streamError,
    // Actions
    startFortuneStream,
    cleanupStream,
    clearStreamingText,
    clearStreamError,
  };
}

export default useFortuneStream;
