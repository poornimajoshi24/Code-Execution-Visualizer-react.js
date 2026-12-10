import { create } from 'zustand';

const useVisualizerStore = create((set, get) => ({
  // ===== CODE STATE =====
  code: '',
  selectedPreset: null,

  // ===== EXECUTION STATE =====
  executionSteps: [],
  currentStepIndex: -1,
  isPlaying: false,
  playSpeed: 1000, // ms between steps
  isExecuting: false,

  // ===== VISUALIZATION DATA =====
  callStack: [],
  memoryHeap: {},
  recursionTree: null,
  complexityData: [],
  activeLineNumber: null,
  variables: {},
  output: [],
  // What the current step is: { type: 'line' | 'call' | 'return' | 'error' | 'done', description }
  currentStep: null,

  // ===== ACTIONS =====
  // Editing the code throws away the old run, so stale steps never point at the wrong lines.
  setCode: (code) => {
    get().reset();
    set({ code });
  },
  setSelectedPreset: (preset) => {
    get().reset();
    set({ selectedPreset: preset, code: preset.code });
  },

  setExecutionSteps: (steps) => set({
    executionSteps: steps,
    currentStepIndex: -1,
    isPlaying: false,
  }),

  goToStep: (index) => {
    const { executionSteps } = get();
    if (index < 0 || index >= executionSteps.length) return;

    const step = executionSteps[index];
    set({
      currentStepIndex: index,
      callStack: step.callStack || [],
      memoryHeap: step.memoryHeap || {},
      recursionTree: step.recursionTree || null,
      // Each step stores one data point; the chart shows the history up to this step.
      complexityData: executionSteps.slice(0, index + 1).map((s) => s.complexityData[0]).filter(Boolean),
      activeLineNumber: step.lineNumber,
      variables: step.variables || {},
      output: step.output || [],
      currentStep: { type: step.type, description: step.description, lineNumber: step.lineNumber },
    });
  },

  nextStep: () => {
    const { currentStepIndex, executionSteps } = get();
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < executionSteps.length) {
      get().goToStep(nextIndex);
    } else {
      set({ isPlaying: false });
    }
  },

  prevStep: () => {
    const { currentStepIndex } = get();
    if (currentStepIndex > 0) {
      get().goToStep(currentStepIndex - 1);
    }
  },

  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaySpeed: (speed) => set({ playSpeed: speed }),
  setIsExecuting: (isExecuting) => set({ isExecuting }),

  reset: () => set({
    executionSteps: [],
    currentStepIndex: -1,
    isPlaying: false,
    callStack: [],
    memoryHeap: {},
    recursionTree: null,
    complexityData: [],
    activeLineNumber: null,
    variables: {},
    output: [],
    currentStep: null,
  }),
}));

export default useVisualizerStore;