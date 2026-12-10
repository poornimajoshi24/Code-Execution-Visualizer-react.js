import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

/** Memory: one cell per stack frame, plus arrays and objects held by variables. */
const MemoryHeap = () => {
  const { memoryHeap } = useVisualizerStore();
  const entries = Object.entries(memoryHeap);
  const totalSize = entries.reduce((sum, [, val]) => sum + (parseInt(val.size, 10) || 0), 0);

  return (
    <AnimatedCard title="Memory" meta={entries.length ? `${totalSize} bytes` : 'Free'} tone="sand" delay={0.34}>
      {entries.length === 0 ? (
        <div className="empty">
          <span className="empty-title">Nothing allocated</span>
          Stack frames and arrays show up here while they exist.
        </div>
      ) : (
        <>
          <div className="mem-meter">
            <div className="mem-meter-top">
              <span>
                {entries.length} {entries.length === 1 ? 'block' : 'blocks'} in use
              </span>
              <b>{totalSize} bytes</b>
            </div>
            <div className="mem-bar">
              <motion.div className="mem-bar-fill" animate={{ width: `${Math.min((totalSize / 500) * 100, 100)}%` }} transition={{ duration: 0.4 }} />
            </div>
          </div>

          <div className="mem-grid">
            <AnimatePresence initial={false} mode="popLayout">
              {entries.map(([address, data]) => (
                <motion.div
                  key={address}
                  layout
                  className={`mem-cell kind-${data.type}`}
                  initial={{ opacity: 0, scale: 0.85, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                >
                  <div className="mem-addr">{address}</div>
                  <div className="mem-name">
                    {data.type === 'stack-frame' ? `frame of ${data.function}()` : data.name || 'unknown'}
                  </div>
                  {typeof data.value !== 'undefined' && <div className="mem-value">{String(data.value).slice(0, 40)}</div>}
                  <div className="mem-size">{data.size}</div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </AnimatedCard>
  );
};

export default MemoryHeap;
