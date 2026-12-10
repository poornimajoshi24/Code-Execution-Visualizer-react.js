import React from 'react';
import { MotionConfig } from 'framer-motion';
import Backdrop from './Backdrop';
import Header from './Header';
import Sidebar from './Sidebar';
import CodeEditor from '../Editor/CodeEditor';
import CallStack from '../Visualizers/CallStack';
import MemoryHeap from '../Visualizers/MemoryHeap';
import RecursionTree from '../Visualizers/RecursionTree';
import ComplexityGraph from '../Visualizers/ComplexityGraph';
import ConsoleOutput from '../Visualizers/ConsoleOutput';
import ExecutionControls from '../Controls/ExecutionControls';

const MainLayout = () => (
  // reducedMotion="user": animations are skipped for people who ask their OS for less motion.
  <MotionConfig reducedMotion="user">
    <Backdrop />
    <div className="app">
      <Sidebar />
      <main className="main">
        <Header />
        <ExecutionControls />
        <div className="grid">
          <CodeEditor />
          <CallStack />
          <RecursionTree />
          <MemoryHeap />
          <ComplexityGraph />
          <ConsoleOutput />
        </div>
      </main>
    </div>
  </MotionConfig>
);

export default MainLayout;
