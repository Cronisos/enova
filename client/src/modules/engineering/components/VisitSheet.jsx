// Contenu de la fiche « Chez l'ingénieur », partagé par la fenêtre en jeu (VisitOverlay) et la page Itinéraire.
// Alertes, avancement, travaux regroupés (un carré par module), matériaux manquants. Toutes les phrases et les
// regroupements viennent de visitView.js.

import { useState } from 'react';
import { engApi } from '../api.js';
import { avancement, bandeaux, costLine, emptyText, groupesVisite, manques, perimeText, planLine, planOption } from '../visitView.js';

/** Plan modifié depuis sa validation : le dire, et le revalider d'un clic (l'itinéraire est recalculé). */
function Perime({ state }) {
  const [etat, setEtat] = useState(null); // null | 'envoi' | message d'erreur
  const texte = perimeText(state);
  if (!texte) return null;
  const revalider = async () => {
    setEtat('envoi');
    try {
      for (const p of state.stale) await engApi.validatePlan(p.planId);
      setEtat(null);
    } catch (e) {
      setEtat(e.message || 'Revalidation impossible.');
    }
  };
  return (
    <div className="vs-alert">
      <span>⚠ {texte}{etat && etat !== 'envoi' ? ` ${etat}` : ''}</span>
      <button type="button" className="vs-btn" disabled={etat === 'envoi'} onClick={revalider} title="Valide de nouveau et recalcule l’itinéraire depuis la position actuelle">
        {etat === 'envoi' ? 'Calcul…' : 'Revalider'}
      </button>
    </div>
  );
}

export default function VisitSheet({ state, compact = false }) {
  if (state?.reason === 'plan modifié') return <div className="vs"><Perime state={state} /></div>;
  const empty = emptyText(state);
  if (empty) return <p className="vs-empty">{empty}</p>;
  if (!state?.modules?.length) return null;
  const choose = (e) => engApi.visitPlan(e.target.value === '' ? null : Number(e.target.value)).catch(() => {});
  const av = avancement(state.modules);
  const mat = manques(state.cost);
  return (
    <div className={`vs${compact ? ' is-compact' : ''}`}>
      {state.alerts?.map((a) => (
        <div key={a.id} className={`vs-alert ${a.kind.startsWith('remplace') ? 'is-ok' : ''}`}>
          <span>{a.text}</span>
          <button type="button" className="vs-btn" onClick={() => engApi.visitDismiss(a.id).catch(() => {})}>Compris</button>
        </div>
      ))}
      {bandeaux(state).map((t) => <div key={t} className="vs-alert"><span>{t}</span></div>)}
      <Perime state={state} />
      <div className="vs-plan">
        <span>{planLine(state)}</span>
        {state.plans.length > 1 && (
          <select value={state.manual ? state.planId : ''} onChange={choose} title="Plan affiché (indépendant du vaisseau piloté)">
            <option value="">Plan automatique</option>
            {state.plans.map((p) => <option key={p.planId} value={p.planId}>{planOption(p)}</option>)}
          </select>
        )}
      </div>
      <div className="vs-avance" title="Étapes faites : chaque grade et chaque effet compte pour une">
        <div className="vs-barre"><div className={av.pct >= 100 ? 'is-fini' : ''} style={{ width: `${av.pct}%` }} /></div>
        <span>{av.texte}</span>
      </div>
      {groupesVisite(state.modules).map((g) => (
        <div key={g.cle} className={`vs-row${g.faits === g.nombre ? ' is-done' : g.enCours ? ' is-cours' : ''}`}>
          <div className="vs-tete">
            <span className="vs-label">{g.nombre > 1 ? `${g.nombre} × ` : ''}{g.module}</span>
            <span className="vs-carres" title={`${g.faits} fait${g.faits > 1 ? 's' : ''} sur ${g.nombre}`}>
              {g.etats.map((e, i) => <i key={i} className={`is-${e}`} />)}
            </span>
            <span className="vs-compte">{g.faits === g.nombre ? '✓' : g.nombre > 1 ? `${g.faits}/${g.nombre}` : g.enCours ? `▸ ${g.enCours}` : ''}</span>
          </div>
          <div className="vs-task">{g.travail}{g.nombre > 1 && g.enCours ? ` · en cours : ${g.enCours}` : ''}</div>
          {g.verrou && <div className="vs-note">{g.verrou}</div>}
          {g.ou && <div className="vs-note">{g.ou}</div>}
          {g.efface && <div className="vs-warn">{g.efface}</div>}
        </div>
      ))}
      {mat && <div className={mat.ok ? 'vs-mat is-ok' : 'vs-mat'}>{mat.texte}</div>}
      {!compact && state.cost?.materials?.length > 0 && (
        <details className="vs-detail">
          <summary>Tous les matériaux de l’escale</summary>
          <ul className="vs-cost">
            {state.cost.materials.map((x) => <li key={x.key} className={x.missing > 0 ? 'is-missing' : ''}>{costLine(x)}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

/** Styles de la fiche (fenêtre en jeu et page). */
export const VISIT_CSS = `
.vs { display: flex; flex-direction: column; gap: 5px; font-size: 13px; }
.vs-empty { color: #8a94a0; font-size: 13px; margin: 0; }
.vs-plan { display: flex; gap: 8px; align-items: center; color: #8a94a0; flex-wrap: wrap; }
.vs-plan select { font: inherit; }
.vs-avance { display: flex; gap: 8px; align-items: center; font-variant-numeric: tabular-nums; }
.vs-avance span { white-space: nowrap; font-weight: 600; }
.vs-barre { flex: 1; height: 7px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; }
.vs-barre div { height: 100%; background: var(--accent); border-radius: 4px; }
.vs-barre div.is-fini { background: #5fd38d; }
.vs-row { padding: 4px 8px; border-left: 3px solid #56606c; background: rgba(255,255,255,.035); }
.vs-row.is-cours { border-left-color: var(--accent); }
.vs-row.is-done { border-left-color: #5fd38d; opacity: .7; }
.vs-tete { display: flex; gap: 8px; align-items: center; }
.vs-label { font-weight: 600; flex: 1; min-width: 0; }
.vs-carres { display: inline-flex; gap: 3px; flex-wrap: wrap; justify-content: flex-end; }
.vs-carres i { width: 9px; height: 9px; border-radius: 2px; background: rgba(255,255,255,.16); }
.vs-carres i.is-fait { background: #5fd38d; }
.vs-carres i.is-en-cours { background: var(--accent); }
.vs-compte { min-width: 2.2em; text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
.vs-row.is-done .vs-compte { color: #5fd38d; }
.vs-task { font-size: 12px; color: #b9c2cc; }
.vs-note { color: #8a94a0; font-size: 12px; }
.vs-warn { color: #ff6b6b; font-size: 12px; }
.vs-alert { display: flex; gap: 8px; align-items: flex-start; padding: 4px 8px; background: rgba(255,107,107,.12); border-left: 3px solid #ff6b6b; }
.vs-alert.is-ok { background: rgba(95,211,141,.12); border-left-color: #5fd38d; }
.vs-alert span { flex: 1; }
.vs-btn { font: inherit; font-size: 12px; cursor: pointer; }
.vs-mat { color: #ff6b6b; }
.vs-mat.is-ok { color: #5fd38d; }
.vs-detail summary { cursor: pointer; color: #8a94a0; font-size: 12px; }
.vs-cost { margin: 4px 0 0; padding-left: 18px; }
.vs-cost .is-missing { color: var(--accent); }
`;
