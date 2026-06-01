import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Fonts inline as base64 in the singlefile build (vite-plugin-singlefile).
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '@fontsource/roboto-mono/400.css';
import '@fontsource/roboto-mono/500.css';

import './styles/tokens.css';
import './styles/app.css';

import { App } from './App';
import { parseMode } from './mode';

const mode = parseMode(window.location.search);
document.documentElement.dataset.mode = mode;

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('missing #root');
createRoot(rootEl).render(
  <StrictMode>
    <App mode={mode} />
  </StrictMode>,
);
