import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@tombp/arcade/arcade.css';
import '@fontsource-variable/archivo/standard.css';
import '@fontsource/patrick-hand/latin-400.css';

import { App } from './App.js';
import './styles.css';
import './matiere.css';
import './table.css';

const racine = document.getElementById('root');
if (racine === null) throw new Error('Point de montage introuvable : #root');
createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
