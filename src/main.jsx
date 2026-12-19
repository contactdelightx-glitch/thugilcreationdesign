import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// No right-click menu and no long-press menu (save image, copy, share...) anywhere on the site, and pictures can't be dragged
// out. Form fields keep theirs so people can still paste their email, password or mobile number.
const isField = (el) => el instanceof Element && el.closest('input, textarea, select, [contenteditable="true"]');
document.addEventListener('contextmenu', (e) => { if (!isField(e.target)) e.preventDefault(); });
document.addEventListener('dragstart', (e) => { if (!isField(e.target)) e.preventDefault(); });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
