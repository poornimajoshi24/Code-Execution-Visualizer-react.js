import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

const LINE_HEIGHT = 22;
const PADDING_TOP = 12;

const KEYWORDS = new Set(
  'const let var function return if else for while do break continue new class extends this of in typeof instanceof true false null undefined switch case default try catch finally throw'.split(
    ' '
  )
);
const TOKEN = /(\/\/.*$|\/\*.*?\*\/|`(?:\\.|[^`])*`|'(?:\\.|[^'])*'|"(?:\\.|[^"])*"|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*|[{}()[\];,.=+\-*/<>!&|?:%]+)/g;

/** Splits one line of JavaScript into coloured tokens (enough for highlighting, not a full parser). */
export function tokenizeLine(line) {
  const parts = [];
  let last = 0;
  line.replace(TOKEN, (match, _g, offset) => {
    if (offset > last) parts.push({ text: line.slice(last, offset) });
    let kind = 'punct';
    if (match.startsWith('//') || match.startsWith('/*')) kind = 'comment';
    else if (/^[`'"]/.test(match)) kind = 'string';
    else if (/^\d/.test(match)) kind = 'number';
    else if (/^[A-Za-z_$]/.test(match)) {
      if (KEYWORDS.has(match)) kind = 'keyword';
      else kind = /^\s*\(/.test(line.slice(offset + match.length)) ? 'fn' : null;
    }
    parts.push({ text: match, kind });
    last = offset + match.length;
    return match;
  });
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}

const CodeEditor = () => {
  const { code, setCode, activeLineNumber, currentStepIndex, currentStep } = useVisualizerStore();
  const isStepping = currentStepIndex >= 0;
  const lines = useMemo(() => code.split('\n'), [code]);
  const gutterCount = Math.max(lines.length, 12);

  const onKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const { selectionStart, selectionEnd } = e.target;
      const next = code.slice(0, selectionStart) + '  ' + code.slice(selectionEnd);
      setCode(next);
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = selectionStart + 2;
      });
    }
  };

  return (
    <AnimatedCard
      title="Source"
      meta={isStepping ? 'Read only while stepping' : 'JavaScript'}
      tone="espresso"
      panelClassName="editor"
      delay={0.1}
      overlay={
      <div className="overlay-card" aria-live="polite">
          {isStepping && activeLineNumber ? (
            <>
              <strong>Line {activeLineNumber}</strong>
              {currentStep?.type === 'error' ? 'stopped with an error' : 'running now'}
            </>
          ) : (
            <>
              <strong>{lines.length} {lines.length === 1 ? 'line' : 'lines'}</strong>
              ready to edit
            </>
          )}
        </div>
      }
    >
      <div className="editor-bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>program.js</span>
      </div>

      <div className="editor-body" style={{ position: 'relative' }}>
        <div className="gutter" aria-hidden="true">
          {Array.from({ length: isStepping ? lines.length : gutterCount }, (_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>

        {isStepping ? (
          <div className="code-lines">
            {lines.map((line, i) => (
              <div key={i} className="code-line">
                {tokenizeLine(line).map((t, j) =>
                  t.kind ? (
                    <span key={j} className={`tk-${t.kind}`}>
                      {t.text}
                    </span>
                  ) : (
                    <React.Fragment key={j}>{t.text}</React.Fragment>
                  )
                )}
                {line === '' && ' '}
              </div>
            ))}
          </div>
        ) : (
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="// Write JavaScript here, or pick an algorithm from the list"
            spellCheck={false}
            aria-label="Code editor"
            style={{ height: gutterCount * LINE_HEIGHT }}
          />
        )}

        {isStepping && activeLineNumber && (
          <motion.div
            className="active-line"
            initial={false}
            animate={{ top: PADDING_TOP + (activeLineNumber - 1) * LINE_HEIGHT }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            aria-hidden="true"
          />
        )}
      </div>

      {isStepping && <div className="editor-note">Editing clears the current run. Press the pencil (Reset) to edit.</div>}
    </AnimatedCard>
  );
};

export default CodeEditor;
