import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './grundlage.css';
import './App.css';

// Hell oder dunkel nach dem System. Plan und 3D-Ansicht bleiben hell: Sie sehen
// aus wie der Ausdruck.
const dunkel = window.matchMedia('(prefers-color-scheme: dark)');
const tonSetzen = () => {
  document.body.dataset.theme = dunkel.matches ? 'dark' : 'light';
};
tonSetzen();
dunkel.addEventListener('change', tonSetzen);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
