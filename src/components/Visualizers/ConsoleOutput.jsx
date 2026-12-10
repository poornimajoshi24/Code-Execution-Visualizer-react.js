import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

const kindOf = (line) => (line.startsWith('Error:') ? 'error' : line.startsWith('Warning:') ? 'warn' : 'out');

/** Console: what the program printed, plus the error if the run stopped on one. */
const ConsoleOutput = () => {
  const { output, currentStep, executionSteps } = useVisualizerStore();
  const error = currentStep?.type === 'error' ? currentStep.description : null;
  const count = output.length + (error ? 1 : 0);

  return (
    <AnimatedCard
      title="Console"
      meta={count ? `${count} ${count === 1 ? 'line' : 'lines'}` : 'Quiet'}
      tone="espresso"
      panelClassName="console"
      className="span-2"
      delay={0.5}
    >
      <div role="log" aria-live="polite">
        {count === 0 ? (
          <div className="con-empty">
            {executionSteps.length ? 'Nothing printed up to this step.' : 'console.log output appears here while the program runs.'}
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {output.map((line, i) => (
              <motion.div key={i} className="con-line" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
                <span className="con-no">{i + 1}</span>
                <span className={`con-${kindOf(line)}`}>{`› ${line}`}</span>
              </motion.div>
            ))}
            {error && (
              <motion.div key="error" className="con-line" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}>
                <span className="con-no">!</span>
                <span className="con-error">{`${error}${currentStep.lineNumber ? ` (line ${currentStep.lineNumber})` : ''}`}</span>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </AnimatedCard>
  );
};

export default ConsoleOutput;
