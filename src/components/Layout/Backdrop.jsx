import React from 'react';

/** Decorative background: thin circles and arcs, kept behind everything and never clickable. */
const Backdrop = () => (
  <div className="backdrop" aria-hidden="true">
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="#c5a58c" strokeOpacity="0.38">
        <circle cx="1240" cy="120" r="260" strokeWidth="1" />
        <circle cx="1240" cy="120" r="196" strokeWidth="0.75" strokeDasharray="2 7" />
        <circle cx="150" cy="820" r="320" strokeWidth="1" />
        <path d="M 980 900 A 460 460 0 0 1 1440 440" strokeWidth="1" />
        <line x1="600" y1="0" x2="600" y2="900" strokeOpacity="0.18" />
      </g>
      <ellipse cx="1290" cy="760" rx="210" ry="150" fill="#a7a58b" fillOpacity="0.12" />
      <ellipse cx="420" cy="80" rx="240" ry="120" fill="#fff9f0" fillOpacity="0.5" />
    </svg>
  </div>
);

export default Backdrop;
