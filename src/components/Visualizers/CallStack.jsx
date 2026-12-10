import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

/** Call stack (newest frame on top) and the variables in the current scope. */
const CallStack = () => {
  const { callStack, variables } = useVisualizerStore();
  const varEntries = Object.entries(variables);

  return (
    <AnimatedCard title="Call stack" meta={callStack.length ? `Depth ${callStack.length}` : 'Empty'} tone="surface" delay={0.18}>
      {callStack.length === 0 ? (
        <div className="empty">
          <span className="empty-title">Nothing on the stack</span>
          Each function call adds a frame here, and each return removes it.
        </div>
      ) : (
        <div className="stack">
          <AnimatePresence initial={false} mode="popLayout">
            {callStack.map((frame, index) => {
              const isTop = index === callStack.length - 1;
              return (
                <motion.div
                  key={frame.id}
                  layout
                  className={`frame ${isTop ? 'is-top' : ''}`}
                  initial={{ opacity: 0, y: -14, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                >
                  <div>
                    <div className="frame-name">{frame.name}()</div>
                    {frame.args && <div className="frame-args">{frame.args}</div>}
                  </div>
                  <span className="frame-depth" title={`Depth ${index + 1}`}>
                    {index + 1}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <div className="vars">
        <h3 className="vars-title">Variables</h3>
        {varEntries.length === 0 ? (
          <div className="empty" style={{ padding: '8px 0 4px', textAlign: 'left' }}>
            Values in the current scope appear here as the code runs.
          </div>
        ) : (
          varEntries.map(([name, info]) => (
            <div key={name} className="var-row">
              <span className="var-name">{name}</span>
              {/* Keyed by value, so a changed value briefly flashes. */}
              <motion.span
                key={info.value}
                className="var-value"
                initial={{ backgroundColor: 'rgba(197, 165, 140, 0.55)' }}
                animate={{ backgroundColor: 'rgba(197, 165, 140, 0)' }}
                transition={{ duration: 0.9 }}
                style={{ borderRadius: 6, padding: '0 4px' }}
              >
                {info.value}
              </motion.span>
            </div>
          ))
        )}
      </div>
    </AnimatedCard>
  );
};

export default CallStack;
