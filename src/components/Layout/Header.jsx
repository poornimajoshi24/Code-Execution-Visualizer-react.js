import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import useVisualizerStore from '../../store/useVisualizerStore';

/** Splits "Fibonacci (Recursive)" into a title and a qualifier. */
const splitName = (name) => {
  const match = name.match(/^(.*?)\s*\((.+)\)$/);
  return match ? { title: match[1], qualifier: match[2] } : { title: name, qualifier: null };
};

/** Masthead: the algorithm being studied, in large type, with the step counter beside it. */
const Header = () => {
  const { selectedPreset, currentStepIndex, executionSteps } = useVisualizerStore();
  const { title, qualifier } = selectedPreset ? splitName(selectedPreset.name) : { title: 'Your own code', qualifier: null };
  const hasRun = executionSteps.length > 0;

  return (
    <header className="masthead">
      <div>
        <AnimatePresence mode="wait">
          <motion.h1
            key={title}
            className="masthead-title"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {title}
          </motion.h1>
        </AnimatePresence>
        <p className="masthead-desc">
          {selectedPreset
            ? selectedPreset.description
            : 'Write any JavaScript, press Execute, and watch the call stack, recursion tree, variables and memory change one statement at a time.'}
        </p>
        {selectedPreset && (
          <div className="masthead-facts">
            {qualifier && <span className="fact">{qualifier}</span>}
            <span className="fact">Time <strong>{selectedPreset.timeComplexity}</strong></span>
            <span className="fact">Space <strong>{selectedPreset.spaceComplexity}</strong></span>
            <span className="fact">{selectedPreset.difficulty}</span>
          </div>
        )}
      </div>

      <div className="stepcount" aria-live="polite">
        {hasRun ? (
          <>
            <span className="stepcount-now">{currentStepIndex + 1}</span>
            <span className="stepcount-total">step of {executionSteps.length}</span>
          </>
        ) : (
          <span className="stepcount-total">Not run yet</span>
        )}
      </div>
    </header>
  );
};

export default Header;
