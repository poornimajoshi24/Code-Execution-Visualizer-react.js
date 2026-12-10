import React from 'react';
import { motion } from 'framer-motion';

/**
 * A section of the workspace: an oversized serif heading, a small live label beside it,
 * and the panel underneath. `tone` picks the surface (surface, cream, sand or espresso),
 * so neighbouring panels don't all look the same.
 */
const AnimatedCard = ({ title, meta, tone = 'surface', className = '', panelClassName = '', delay = 0, children, id, overlay }) => (
  <motion.section
    id={id}
    className={className}
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    aria-label={title}
  >
    {title && (
      <header className="section-head">
        <h2 className="section-title">{title}</h2>
        {meta && <span className="section-meta">{meta}</span>}
      </header>
    )}
    <div className="panel-wrap">
      {overlay}
      <div className={`panel tone-${tone} ${panelClassName}`}>{children}</div>
    </div>
  </motion.section>
);

export default AnimatedCard;
