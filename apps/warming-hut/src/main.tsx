import { ClipboardList, FileText, Flame, Info, Radio, Thermometer, Wind } from 'lucide-react';
import type { ReactNode } from 'react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const navIcons: Record<string, ReactNode> = {
  '/': <Thermometer />,
  '/radio': <Radio />,
  '/board': <ClipboardList />,
  '/stove': <Flame />,
  '/mast': <Wind />,
  '/shift': <FileText />,
  '/about': <Info />,
};

mountApp({ ...config, nav: config.nav.map((n) => ({ ...n, icon: navIcons[n.to] })) }, <App />);
