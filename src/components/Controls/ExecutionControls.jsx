import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { FiPlay, FiPause, FiSkipForward, FiSkipBack, FiRotateCcw, FiEdit2 } from 'react-icons/fi';
import useVisualizerStore from '../../store/useVisualizerStore';
import useExecutionPlayer from '../../hooks/useExecutionPlayer';

const SPEEDS = [
  { label: '0.5x', value: 2000 },
  { label: '1x', value: 1000 },
  { label: '2x', value: 500 },
  { label: '4x', value: 250 },
];

/** Execute button that leans a little toward the cursor. */
const MagneticButton = ({ children, ...props }) => {
  const ref = useRef(null);
  const x = useSpring(useMotionValue(0), { stiffness: 250, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 250, damping: 18 });

  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.18);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.25);
  };
  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button ref={ref} style={{ x, y }} onMouseMove={onMove} onMouseLeave={onLeave} whileTap={{ scale: 0.96 }} {...props}>
      {children}
    </motion.button>
  );
};

const ControlButton = ({ children, onClick, disabled, title, className = '' }) => (
  <motion.button
    type="button"
    className={`ctrl ${className}`}
    onClick={onClick}
    disabled={disabled}
    title={title}
    aria-label={title}
    whileTap={disabled ? undefined : { scale: 0.9 }}
  >
    {children}
  </motion.button>
);

/** Sticky toolbar: run, playback, speed, and a progress track you can click to jump to a step. */
const ExecutionControls = () => {
  const { isPlaying, playSpeed, setPlaySpeed, currentStepIndex, executionSteps, isExecuting, currentStep, nextStep, prevStep, reset, goToStep } =
    useVisualizerStore();
  const { executeCode, play, pause, restart, isAtEnd, isAtStart, progress } = useExecutionPlayer();
  const hasSteps = executionSteps.length > 0;
  const trackRef = useRef(null);

  const seek = (clientX) => {
    if (!hasSteps) return;
    const r = trackRef.current.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    goToStep(Math.round(fraction * (executionSteps.length - 1)));
  };

  const onTrackKey = (e) => {
    if (!hasSteps) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextStep();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevStep();
    } else if (e.key === 'Home') {
      e.preventDefault();
      goToStep(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      goToStep(executionSteps.length - 1);
    }
  };

  const narration = currentStep?.description || (hasSteps ? '' : 'Press Execute to record every step');
  const isError = currentStep?.type === 'error';

  return (
    <div className="toolbar" role="toolbar" aria-label="Execution controls">
      <MagneticButton type="button" className="btn-run" onClick={executeCode} disabled={isExecuting}>
        <span className="btn-run-dot" aria-hidden="true" />
        {isExecuting ? 'Executing…' : 'Execute'}
      </MagneticButton>

      <div className="ctrls">
        <ControlButton onClick={reset} disabled={!hasSteps} title="Reset (edit code)">
          <FiEdit2 size={16} />
        </ControlButton>
        <ControlButton onClick={restart} disabled={!hasSteps} title="Restart">
          <FiRotateCcw size={16} />
        </ControlButton>
        <ControlButton onClick={prevStep} disabled={isAtStart || !hasSteps} title="Previous step">
          <FiSkipBack size={16} />
        </ControlButton>
        <ControlButton
          onClick={isPlaying ? pause : play}
          disabled={!hasSteps && !isPlaying}
          title={isPlaying ? 'Pause' : 'Play'}
          className={`ctrl-play ${isPlaying ? 'is-playing' : ''}`}
        >
          {isPlaying ? <FiPause size={18} /> : <FiPlay size={18} style={{ marginLeft: 2 }} />}
        </ControlButton>
        <ControlButton onClick={nextStep} disabled={isAtEnd || !hasSteps} title="Next step">
          <FiSkipForward size={16} />
        </ControlButton>
      </div>

      <div className="speeds" role="group" aria-label="Playback speed">
        {SPEEDS.map((option) => {
          const active = playSpeed === option.value;
          return (
            <button
              key={option.value}
              type="button"
              className={`speed ${active ? 'is-active' : ''}`}
              onClick={() => setPlaySpeed(option.value)}
              aria-pressed={active}
            >
              {active && <motion.span layoutId="speed-pill" className="speed-pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>

      <div className="progress">
        <div className="progress-narration">
          <b className={isError ? 'is-error' : ''} title={narration}>
            {narration}
          </b>
          <span>{hasSteps ? `${currentStepIndex + 1} / ${executionSteps.length}` : 'No steps'}</span>
        </div>
        <div
          ref={trackRef}
          className="track"
          role="slider"
          tabIndex={hasSteps ? 0 : -1}
          aria-label="Step"
          aria-disabled={!hasSteps}
          aria-valuemin={1}
          aria-valuemax={Math.max(1, executionSteps.length)}
          aria-valuenow={Math.max(1, currentStepIndex + 1)}
          onClick={(e) => seek(e.clientX)}
          onKeyDown={onTrackKey}
        >
          <div className="track-rail" />
          <motion.div className="track-fill" animate={{ width: `${progress}%` }} transition={{ duration: 0.3, ease: 'easeOut' }} />
          {hasSteps && <motion.div className="track-knob" animate={{ left: `${progress}%` }} transition={{ duration: 0.3, ease: 'easeOut' }} />}
        </div>
      </div>
    </div>
  );
};

export default ExecutionControls;
