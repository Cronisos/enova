// Rubrique « Mes vaisseaux » : ses onglets (Mes vaisseaux · Porte-vaisseaux · Builds, d'après core/navigation.js), puis
// la flotte ou le porte-vaisseaux.

import { Route, Routes } from 'react-router';
import Onglets from '../../core/Onglets.jsx';
import FlottePage from './FlottePage.jsx';
import PorteVaisseauxPage from './PorteVaisseauxPage.jsx';
import PageIntrouvable from '../../core/PageIntrouvable.jsx';

export default function VaisseauxModule() {
  return (
    <div className="module">
      <Onglets de="vaisseaux" />
      <Routes>
        <Route index element={<FlottePage />} />
        <Route path="porte-vaisseaux" element={<PorteVaisseauxPage />} />
        <Route path="*" element={<PageIntrouvable retour="/vaisseaux" nom="Mes vaisseaux" />} />
      </Routes>
    </div>
  );
}
