import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

const NODE_WIDTH = 136;
const NODE_HEIGHT = 46;
const LEVEL_GAP = 58;
const SIBLING_GAP = 18;
const PAD = 16;

const getSubtreeWidth = (node) => {
  if (!node || !node.children || node.children.length === 0) return NODE_WIDTH;
  const childrenWidth = node.children.reduce((sum, child) => sum + getSubtreeWidth(child), 0);
  return Math.max(NODE_WIDTH, childrenWidth + SIBLING_GAP * (node.children.length - 1));
};

const layoutTree = (node, x = 0, y = 0) => {
  if (!node) return [];
  const items = [];
  const subtreeW = getSubtreeWidth(node);
  items.push({ ...node, x: x + subtreeW / 2 - NODE_WIDTH / 2, y });
  if (node.children && node.children.length > 0) {
    let childX = x;
    node.children.forEach((child) => {
      const childW = getSubtreeWidth(child);
      items.push(...layoutTree(child, childX, y + NODE_HEIGHT + LEVEL_GAP));
      childX += childW + SIBLING_GAP;
    });
  }
  return items;
};

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

// Colours per state: the call running now, calls waiting on a result, and calls that returned.
const STATES = {
  active: { fill: '#f3e2d7', stroke: '#b26b52', text: '#8e4f39', width: 2 },
  waiting: { fill: '#fff9f0', stroke: '#c5a58c', text: '#49352d', width: 1.25 },
  resolved: { fill: '#ebe8dd', stroke: '#71836b', text: '#4f5d4a', width: 1.25 },
};

/** The recursion tree: every call becomes a node, and its return value appears when it resolves. */
const RecursionTree = () => {
  const { recursionTree, callStack } = useVisualizerStore();
  // Frames and tree nodes share a number: frame-7 is node-7.
  const activeNodeId = callStack.length ? callStack[callStack.length - 1].id.replace('frame-', 'node-') : null;

  const { nodes, links, width, height } = useMemo(() => {
    if (!recursionTree) return { nodes: [], links: [], width: 0, height: 0 };
    const flat = layoutTree(recursionTree, PAD, PAD);
    const byId = {};
    flat.forEach((n) => (byId[n.id] = n));
    const links = [];
    const walk = (node) => {
      (node.children || []).forEach((child) => {
        const a = byId[node.id];
        const b = byId[child.id];
        if (a && b) {
          const x1 = a.x + NODE_WIDTH / 2;
          const y1 = a.y + NODE_HEIGHT;
          const x2 = b.x + NODE_WIDTH / 2;
          const y2 = b.y;
          const my = (y1 + y2) / 2;
          links.push({ id: child.id, d: `M${x1} ${y1} C${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`, resolved: child.status === 'resolved' });
        }
        walk(child);
      });
    };
    walk(recursionTree);
    const maxX = Math.max(...flat.map((n) => n.x + NODE_WIDTH), 320);
    const maxY = Math.max(...flat.map((n) => n.y + NODE_HEIGHT), 120);
    return { nodes: flat, links, width: maxX + PAD, height: maxY + PAD };
  }, [recursionTree]);

  const callCount = nodes.filter((n) => n.id !== 'root').length;

  return (
    <AnimatedCard
      title="Recursion tree"
      meta={callCount ? `${callCount} ${callCount === 1 ? 'call' : 'calls'}` : 'Waiting'}
      tone="cream"
      panelClassName="tree-panel"
      className="span-2"
      delay={0.26}
    >
      {!recursionTree ? (
        <div className="empty">
          <span className="empty-title">The tree grows as functions call each other</span>
          Run Fibonacci or Merge Sort to see it branch.
        </div>
      ) : (
        <>
          <div className="tree-scroll">
            <svg className="tree-svg" width={width} height={height} role="img" aria-label={`Recursion tree with ${callCount} calls`}>
              <AnimatePresence>
                {links.map((link) => (
                  <motion.path
                    key={link.id}
                    d={link.d}
                    fill="none"
                    stroke={link.resolved ? '#a7a58b' : '#c5a58c'}
                    strokeWidth="1.5"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  />
                ))}
              </AnimatePresence>

              {nodes.map((node) => {
                const state = node.id === activeNodeId ? 'active' : node.status === 'resolved' ? 'resolved' : 'waiting';
                const c = STATES[state];
                const label = node.id === 'root' ? 'program' : `${node.name}(${node.args})`;
                return (
                  <motion.g
                    key={node.id}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    style={{ transformOrigin: `${node.x + NODE_WIDTH / 2}px ${node.y + NODE_HEIGHT / 2}px` }}
                  >
                    <title>{`${label}${node.result !== undefined ? ` returned ${node.result}` : ''}`}</title>
                    {state === 'active' && (
                      <motion.rect
                        x={node.x - 5}
                        y={node.y - 5}
                        width={NODE_WIDTH + 10}
                        height={NODE_HEIGHT + 10}
                        rx="17"
                        fill="none"
                        stroke="#b26b52"
                        strokeWidth="1"
                        animate={{ opacity: [0.15, 0.6, 0.15] }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      />
                    )}
                    <rect x={node.x} y={node.y} width={NODE_WIDTH} height={NODE_HEIGHT} rx="13" fill={c.fill} stroke={c.stroke} strokeWidth={c.width} />
                    <text
                      x={node.x + NODE_WIDTH / 2}
                      y={node.y + (node.result !== undefined ? 19 : 28)}
                      textAnchor="middle"
                      fill={c.text}
                      fontSize="11.5"
                      fontWeight="500"
                      fontFamily="var(--font-mono)"
                    >
                      {clip(label, 18)}
                    </text>
                    {node.result !== undefined && node.id !== 'root' && (
                      <text
                        x={node.x + NODE_WIDTH / 2}
                        y={node.y + 38}
                        textAnchor="middle"
                        fill={c.text}
                        fontSize="17"
                        fontStyle="italic"
                        fontFamily="var(--font-serif)"
                        fontWeight="600"
                        style={{ fontVariantNumeric: 'lining-nums' }}
                      >
                        = {clip(String(node.result), 15)}
                      </text>
                    )}
                  </motion.g>
                );
              })}
            </svg>
          </div>

          <div className="tree-legend">
            <span>
              <i style={{ borderColor: STATES.active.stroke, background: STATES.active.fill }} /> Running now
            </span>
            <span>
              <i style={{ borderColor: STATES.waiting.stroke, background: STATES.waiting.fill }} /> Waiting for a result
            </span>
            <span>
              <i style={{ borderColor: STATES.resolved.stroke, background: STATES.resolved.fill }} /> Returned
            </span>
          </div>
        </>
      )}
    </AnimatedCard>
  );
};

export default RecursionTree;
