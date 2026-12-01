import { render, screen, fireEvent, act } from '@testing-library/react';
import App from './App';
import useVisualizerStore from './store/useVisualizerStore';

// Jest 27 (bundled with react-scripts) can't resolve this package's ESM exports; the highlighter
// is purely visual, so a plain <pre> is enough for this test.
jest.mock('react-syntax-highlighter', () => ({ Prism: ({ children }) => <pre>{children}</pre> }));
jest.mock('react-syntax-highlighter/dist/esm/styles/prism', () => ({ vscDarkPlus: {} }));

beforeAll(() => {
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
});

test('pick a preset, execute it and step to the end', () => {
  render(<App />);
  fireEvent.click(screen.getByText(/Factorial/));
  fireEvent.click(screen.getByText('Execute'));

  const { executionSteps } = useVisualizerStore.getState();
  expect(executionSteps.length).toBeGreaterThan(10);
  expect(executionSteps.some((s) => s.type === 'error')).toBe(false);

  act(() => useVisualizerStore.getState().goToStep(executionSteps.length - 1));
  expect(screen.getByText('120')).toBeInTheDocument();
});
