import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import './FloatingPrompt.css';
import PropTypes from 'prop-types';

function FloatingPrompt({ visible, shouldReduceMotion = true, children }) {
  const reducedMotion = useReducedMotion();
  const animateEntrance = !reducedMotion && !shouldReduceMotion;

  return (
    <AnimatePresence>
      {visible && (
        <div className="floating-prompt-container">
          <motion.div
            className="floating-prompt-modal"
            initial={{
              y: animateEntrance ? 18 : 0,
              opacity: reducedMotion ? 1 : 0,
            }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.22 }}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

FloatingPrompt.propTypes = {
  visible: PropTypes.bool.isRequired,
  shouldReduceMotion: PropTypes.bool,
  children: PropTypes.node,
};

export default FloatingPrompt;
