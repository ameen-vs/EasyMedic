// Point d'entrée de l'application React
import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import Application from './App.jsx';

const elementRacine = document.getElementById('root');

if (elementRacine) {
  createRoot(elementRacine).render(
    <StrictMode>
      <Application />
    </StrictMode>
  );
}
