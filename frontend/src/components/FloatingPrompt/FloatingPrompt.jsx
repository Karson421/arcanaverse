import { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import './FloatingPrompt.css';
import PropTypes from 'prop-types';

function FloatingPrompt({
  onDismiss,
  visible,
  shouldReduceMotion = true,
  label,
  children,
}) {
  const reducedMotion = useReducedMotion();
  const animateEntrance = !reducedMotion && !shouldReduceMotion;

  const dialog = useRef(null);
  useEffect(() => {
    if (!visible) return;
    const previous = document.activeElement;
    const panel = dialog.current;
    panel?.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, [visible]);
  function handleKey(event) {
    if (event.key === 'Escape' && onDismiss) {
      event.preventDefault();
      onDismiss();
      return;
    }
    if (event.key !== 'Tab') return;
    const controls = [
      ...dialog.current.querySelectorAll(
        'button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),summary,a[href]',
      ),
    ].filter((el) => el.getClientRects().length);
    if (controls.length === 0) {
      event.preventDefault();
      return;
    }
    const current = controls.indexOf(document.activeElement);
    if (
      current < 0 ||
      (event.shiftKey ? current === 0 : current === controls.length - 1)
    ) {
      event.preventDefault();
      controls[event.shiftKey ? controls.length - 1 : 0]?.focus();
    }
  }
  return (
    <AnimatePresence>
      {visible && (
        <div
          className="floating-prompt-container"
          onMouseDown={(event) => {
            if (onDismiss && event.target === event.currentTarget) {
              onDismiss();
            }
          }}
        >
          <motion.div
            className="floating-prompt-modal"
            role="dialog"
            ref={dialog}
            tabIndex={-1}
            aria-modal="true"
            aria-label={label || (onDismiss ? 'Daily fortune' : 'Sign in')}
            onKeyDown={handleKey}
            initial={{
              y: animateEntrance ? 18 : 0,
              opacity: reducedMotion ? 1 : 0,
            }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.22 }}
          >
            {onDismiss && (
              <button
                type="button"
                className="floating-prompt-close"
                aria-label="Close dialog"
                onClick={onDismiss}
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

FloatingPrompt.propTypes = {
  onDismiss: PropTypes.func,
  visible: PropTypes.bool.isRequired,
  shouldReduceMotion: PropTypes.bool,
  label: PropTypes.string,
  children: PropTypes.node,
};

export default FloatingPrompt;
