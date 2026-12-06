import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import './theme.css';
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsProvider } from './SettingsContext';

export function mount(node: ReactNode) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode><SettingsProvider>{node}</SettingsProvider></StrictMode>,
  );
}
