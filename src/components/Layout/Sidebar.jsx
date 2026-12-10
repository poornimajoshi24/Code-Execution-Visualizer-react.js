import React from 'react';
import { motion } from 'framer-motion';
import { getCategorizedPresets } from '../../data/presetAlgorithms';
import useVisualizerStore from '../../store/useVisualizerStore';

const BrandMark = () => (
  <svg className="brand-mark" viewBox="0 0 38 38" aria-hidden="true">
    <rect x="0.5" y="0.5" width="37" height="37" rx="11" fill="#2a1e19" />
    <path d="M19 12 L12 24 M19 12 L26 24" stroke="#c5a58c" strokeWidth="1.5" fill="none" />
    <circle cx="19" cy="11" r="3.4" fill="#b26b52" />
    <circle cx="12" cy="25" r="3" fill="#f1e4d4" />
    <circle cx="26" cy="25" r="3" fill="#a7a58b" />
  </svg>
);

/** Left rail: the algorithm presets, grouped by category. */
const Sidebar = () => {
  const { selectedPreset, setSelectedPreset } = useVisualizerStore();
  const categories = getCategorizedPresets();

  return (
    <nav className="rail" aria-label="Algorithms">
      <div className="brand">
        <BrandMark />
        <div>
          <div className="brand-name">Execution Visualizer</div>
          <div className="brand-sub">Step through JavaScript</div>
        </div>
      </div>

      <h2 className="rail-title">Algorithms</h2>

      <div className="rail-groups">
        {Object.entries(categories).map(([category, presets]) => (
          <div key={category} className="rail-group">
            <h3 className="rail-group-name">{category}</h3>
            {presets.map((preset) => {
              const active = selectedPreset?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  className="rail-item"
                  onClick={() => setSelectedPreset(preset)}
                  aria-current={active ? 'true' : undefined}
                >
                  {active && (
                    <>
                      <motion.span layoutId="rail-active" className="rail-item-active-bg" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                      <motion.span layoutId="rail-bar" className="rail-item-active-bar" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                    </>
                  )}
                  <span className="rail-item-name">{preset.name}</span>
                  <span className="rail-item-meta">
                    {preset.timeComplexity}, {preset.difficulty.toLowerCase()}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="rail-foot">
        Pick an algorithm or write your own code, then press Execute.
        <br />
        <a href="https://github.com/poornimajoshi24/Code-Execution-Visualizer-react.js" target="_blank" rel="noopener noreferrer">
          Source on GitHub
        </a>
      </div>
    </nav>
  );
};

export default Sidebar;
