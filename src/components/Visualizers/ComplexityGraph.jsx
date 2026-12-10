import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import AnimatedCard from '../Common/AnimatedCard';
import useVisualizerStore from '../../store/useVisualizerStore';

/**
 * Execution profile: real measurements from the run, not theoretical curves.
 * - Statements executed (cumulative) shows how much work the code does.
 * - Call-stack depth shows recursion going down and unwinding.
 */
const ComplexityGraph = () => {
  const { complexityData, selectedPreset } = useVisualizerStore();

  const chartData = useMemo(
    () => complexityData.map((point) => ({ step: point.step, 'Statements executed': point.operations, 'Stack depth': point.depth })),
    [complexityData]
  );
  const totalStatements = chartData.length ? chartData[chartData.length - 1]['Statements executed'] : 0;
  const maxDepth = chartData.reduce((m, p) => Math.max(m, p['Stack depth']), 0);
  const axis = { fill: '#805b49', fontSize: 11, fontFamily: 'Manrope, sans-serif' };

  return (
    <AnimatedCard title="Profile" meta={chartData.length ? `${chartData.length} steps measured` : 'No data'} tone="surface" delay={0.42}>
      {chartData.length === 0 ? (
        <div className="empty">
          <span className="empty-title">No measurements yet</span>
          Run the code to see how much work it does at each step.
        </div>
      ) : (
        <>
          <div className="profile-stats">
            <div>
              <span className="stat-num">{totalStatements}</span>
              <span className="stat-label">statements</span>
            </div>
            <div>
              <span className="stat-num">{maxDepth}</span>
              <span className="stat-label">max stack depth</span>
            </div>
            {selectedPreset && (
              <div>
                <span className="stat-num" style={{ fontFamily: 'var(--font-mono)', fontSize: 22, lineHeight: '34px' }}>
                  {selectedPreset.timeComplexity}
                </span>
                <span className="stat-label">expected time</span>
              </div>
            )}
          </div>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
              <CartesianGrid stroke="rgba(73, 53, 45, 0.1)" vertical={false} />
              <XAxis dataKey="step" tick={axis} stroke="rgba(73, 53, 45, 0.25)" tickLine={false} />
              <YAxis yAxisId="ops" tick={axis} stroke="transparent" tickLine={false} />
              <YAxis yAxisId="depth" orientation="right" allowDecimals={false} tick={axis} stroke="transparent" tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#fff9f0', border: '1px solid rgba(73,53,45,0.18)', borderRadius: 12, fontSize: 12, color: '#49352d' }}
                labelFormatter={(s) => `Step ${s}`}
              />
              <Line yAxisId="ops" type="monotone" dataKey="Statements executed" stroke="#805b49" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line yAxisId="depth" type="stepAfter" dataKey="Stack depth" stroke="#b26b52" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
          <div className="tree-legend" style={{ marginTop: 4 }}>
            <span>
              <i style={{ borderColor: '#805b49', background: '#805b49', height: 3, borderRadius: 2 }} /> Statements executed (left axis)
            </span>
            <span>
              <i style={{ borderColor: '#b26b52', background: '#b26b52', height: 3, borderRadius: 2 }} /> Stack depth (right axis)
            </span>
          </div>
        </>
      )}
    </AnimatedCard>
  );
};

export default ComplexityGraph;
