import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import AnimatedCard from "../Common/AnimatedCard";
import useVisualizerStore from "../../store/useVisualizerStore";

/**
 * Execution profile: real measurements from the run, not theoretical curves.
 * - Statements executed (cumulative) shows how much work the code does.
 * - Call-stack depth shows recursion going down and unwinding.
 */
const ComplexityGraph = () => {
  const { complexityData, selectedPreset } = useVisualizerStore();

  const chartData = useMemo(
    () =>
      complexityData.map((point) => ({
        step: point.step,
        "Statements executed": point.operations,
        "Stack depth": point.depth,
      })),
    [complexityData],
  );

  const totalStatements = chartData.length ? chartData[chartData.length - 1]["Statements executed"] : 0;
  const maxDepth = chartData.reduce((m, p) => Math.max(m, p["Stack depth"]), 0);

  return (
    <AnimatedCard title="Execution Profile" icon="📊" glowColor="var(--accent-yellow)" delay={0.4}>
      {chartData.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px", color: "var(--text-secondary)", fontSize: "13px" }}>
          Run the code to see how much work it does at each step
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: "16px", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px" }}>
            <span>Statements: <strong style={{ color: "var(--text-primary)" }}>{totalStatements}</strong></span>
            <span>Max stack depth: <strong style={{ color: "var(--text-primary)" }}>{maxDepth}</strong></span>
            {selectedPreset && (
              <span>Expected: <strong style={{ color: "var(--text-primary)" }}>{selectedPreset.timeComplexity}</strong></span>
            )}
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
              <XAxis dataKey="step" tick={{ fill: "var(--text-secondary)", fontSize: 10 }} stroke="var(--border-color)" />
              <YAxis yAxisId="ops" tick={{ fill: "var(--text-secondary)", fontSize: 10 }} stroke="var(--border-color)" />
              <YAxis yAxisId="depth" orientation="right" allowDecimals={false} tick={{ fill: "var(--text-secondary)", fontSize: 10 }} stroke="var(--border-color)" />
              <Tooltip
                contentStyle={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  fontSize: "11px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "10px" }} />
              <Line yAxisId="ops" type="monotone" dataKey="Statements executed" stroke="var(--accent-blue)" strokeWidth={2} dot={false} isAnimationActive={false} />
              <Line yAxisId="depth" type="stepAfter" dataKey="Stack depth" stroke="var(--accent-orange)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </>
      )}
    </AnimatedCard>
  );
};

export default ComplexityGraph;
