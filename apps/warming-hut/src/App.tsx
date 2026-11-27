import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { BoardPage } from './pages/BoardPage';
import { HomePage } from './pages/HomePage';
import { MastPage } from './pages/MastPage';
import { RadioPage } from './pages/RadioPage';
import { ShiftReportPage } from './pages/ShiftReportPage';
import { StoveLogPage } from './pages/StoveLogPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/radio" element={<AppShell><RadioPage /></AppShell>} />
      <Route path="/board" element={<AppShell><BoardPage /></AppShell>} />
      <Route path="/stove" element={<AppShell><StoveLogPage /></AppShell>} />
      <Route path="/mast" element={<AppShell><MastPage /></AppShell>} />
      <Route path="/shift" element={<AppShell><ShiftReportPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
