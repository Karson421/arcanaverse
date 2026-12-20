import { motion, useReducedMotion } from 'framer-motion';
import './LoadingAnimation.css';
import PropTypes from 'prop-types';

const loadingText = {
  initial: { opacity: 0.3 },
  animate: {
    opacity: 1,
    transition: {
      duration: 1,
      repeat: Infinity,
      repeatType: 'reverse',
    },
  },
};

function LoadingAnimation({ text = 'Shuffling your destiny...' }) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="loading-wrapper" role="status" aria-live="polite">
      <motion.div
        className="spinner"
        aria-hidden="true"
        animate={reducedMotion ? undefined : { rotate: 360 }}
        transition={
          reducedMotion
            ? undefined
            : {
                duration: 1.5,
                repeat: Infinity,
                ease: 'linear',
              }
        }
      />

      <motion.p
        className="loading-text"
        variants={reducedMotion ? undefined : loadingText}
        initial={reducedMotion ? false : 'initial'}
        animate={reducedMotion ? undefined : 'animate'}
      >
        {text}
      </motion.p>
    </div>
  );
}

LoadingAnimation.propTypes = {
  text: PropTypes.string,
};

export default LoadingAnimation;
