import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// import './index.css'
import './firebase'; // inizializza Firebase prima di tutto
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
