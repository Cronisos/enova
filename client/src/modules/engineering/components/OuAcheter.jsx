// « Où les acheter (Inara) » : la recherche d'équipement d'Inara pour les pièces à acheter d'un plan, autour du système
// actuel. L'adresse est préparée par le constructeur de builds, d'après la liste Inara qu'il a en mémoire ; elle est
// redemandée au survol, pour partir du système où le vaisseau se trouve à ce moment-là.

import { useEffect, useState } from 'react';
import { api } from '../../../core/api.js';

/** @returns [{ url, missing } | { erreur } | null, redemander] */
export function useInaraPieces(shipType, modules) {
  const [inara, setInara] = useState(null);
  const cle = modules.join(',');
  const chercher = () => {
    if (!cle) return setInara(null);
    return api('/modules/builder/inara/modules', { method: 'POST', body: { shipType, modules: cle.split(',') } })
      .then(setInara).catch((e) => setInara({ erreur: e.message }));
  };
  useEffect(() => {
    chercher();
  }, [shipType, cle]);
  return [inara, chercher];
}

export function LienInara({ inara, chercher, className = 'btn small' }) {
  if (!inara?.url) return null;
  return (
    <a className={className} href={inara.url} target="_blank" rel="noreferrer" onMouseEnter={chercher}
      title="Nouvel onglet : où acheter ces pièces, autour du système actuel (Inara met 10 à 20 s à répondre)">
      Où les acheter (Inara) ↗
    </a>
  );
}

/** Ce que la recherche ne couvre pas : liste Inara absente, ou pièces qu'elle ne connaît pas. */
export function NotesInara({ inara }) {
  return (
    <>
      {inara?.erreur && <p className="small muted">Recherche Inara indisponible : {inara.erreur} La liste se charge dans Mes vaisseaux → Builds, bouton « Charger la liste Inara ».</p>}
      {inara?.missing?.length > 0 && <p className="small muted">Absents de la liste Inara : {inara.missing.join(', ')}</p>}
    </>
  );
}
