import React from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

const CodeEditor = () => {
  const { code, setCode, activeLineNumber, selectedPreset, currentStepIndex } = useVisualizerStore();
  const isStepping = currentStepIndex >= 0;

  // Custom style to highlight the active line
  const customLineProps = (lineNumber) => {
    const style = { display: 'block', width: '100%' };
    if (lineNumber === activeLineNumber) {
      style.backgroundColor = 'rgba(0, 212, 255, 0.15)';
      style.borderLeft = '3px solid var(--accent-blue)';
      style.paddingLeft = '8px';
    }
    return { style };
  };

  return (
    <AnimatedCard
      title="Code Editor"
      icon="📝"
      glowColor="var(--accent-blue)"
      delay={0}
    >
      {/* Algorithm Info */}
      {selectedPreset && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: '12px',
            background: 'rgba(123, 97, 255, 0.08)',
            borderRadius: 'var(--radius-sm)',
            border: '1px solid rgba(123, 97, 255, 0.2)',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
            {selectedPreset.icon} {selectedPreset.name}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            {selectedPreset.description}
          </div>
          <div
            style={{
              display: 'flex',
              gap: '16px',
              marginTop: '6px',
              fontSize: '11px',
            }}
          >
            <span style={{ color: 'var(--accent-green)' }}>
              Time: {selectedPreset.timeComplexity}
            </span>
            <span style={{ color: 'var(--accent-orange)' }}>
              Space: {selectedPreset.spaceComplexity}
            </span>
          </div>
        </div>
      )}

      {/* While a run is being played back, show the highlighted, read-only view with the
          active line marked. Otherwise show a plain, visible editor. (The old version hid an
          invisible textarea over the highlighter, so the cursor never lined up with the text.) */}
      {isStepping ? (
        <div>
          <SyntaxHighlighter
            language="javascript"
            style={vscDarkPlus}
            showLineNumbers
            wrapLines
            lineProps={customLineProps}
            customStyle={{
              margin: 0,
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              background: 'rgba(0, 0, 0, 0.3)',
              maxHeight: '320px',
            }}
          >
            {code}
          </SyntaxHighlighter>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>
            Editing the code clears the current run. Press the ✎ Reset button to edit.
          </div>
        </div>
      ) : (
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault();
              const { selectionStart, selectionEnd } = e.target;
              const next = code.slice(0, selectionStart) + '  ' + code.slice(selectionEnd);
              setCode(next);
              requestAnimationFrame(() => {
                e.target.selectionStart = e.target.selectionEnd = selectionStart + 2;
              });
            }
          }}
          placeholder="// Write JavaScript here, or pick an algorithm from the sidebar"
          spellCheck={false}
          aria-label="Code editor"
          style={{
            width: '100%',
            minHeight: '260px',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            lineHeight: 1.5,
            padding: '14px',
            resize: 'vertical',
            color: 'var(--text-primary)',
            background: 'rgba(0, 0, 0, 0.3)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-sm)',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      )}
    </AnimatedCard>
  );
};

export default CodeEditor;