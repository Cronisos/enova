import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { engApi, useEngineeringRefresh } from '../api.js';
import StopCard from '../components/StopCard.jsx';
import VisitSheet, { VISIT_CSS } from '../components/VisitSheet.jsx';
import { visitTitle } from '../visitView.js';
import { useEvent } from '../../../core/stream.js';
import RuleBadges from '../components/RuleBadges.jsx';
import {
  LEGEND, NO_PLAN, NO_RECOMPUTE, REMOTE_SUBTITLE, TITLE, UNKNOWN_POSITION, al, allStops, bannerText, computeButton, engineerOptionText, excludedItems,
  ifUnlockedText, impossibleLine, materialsLine, orderText, partTitle, planCheckText, remoteHereText, remoteLine, splitNotes, startLabel, storeWarningText,
  unlockLines, warningLines,
} from '../routeView.js';
import { carteTrajet, groupesDistance, resumeEscale, texteTravail, travaux } from '../routeGroupes.js';
import RouteMap, { Sky } from '../../../core/carteRoute/RouteMap.jsx';

const START_KINDS = ['position', 'sol', 'colonia', 'engineer'];

/** Chiffre du résumé : la valeur en grand, son nom dessous. */
function Chiffre({ valeur, nom, ton = '' }) {
  return (
    <div className={`iti-chiffre ${ton}`}>
      <b>{valeur}</b>
      <span>{nom}</span>
    </div>
  );
}

/**
 * Une escale, en une ligne : numéro, ingénieur, système, distance, ce qui s'y fait. Un clic l'ouvre : travaux regroupés,
 * déblocage, matériaux, puis tout le détail (l'ancienne carte) replié.
 */
function Escale({ stop, ouvert, onToggle, result, live, names, engs, labels, rules, busy, onExclude }) {
  const eng = engs.get(stop.engineer) || null;
  const t = travaux(stop.tasks, live.done);
  const fini = t.total > 0 && t.faits === t.total && !t.references.length;
  const mats = materialsLine(stop, live);
  const unlock = unlockLines(stop.unlock, { names, home: result.from?.region });
  const aMonter = warningLines(stop.tasks, { result, names }).filter((w) => w.rule === 'newModule').length;
  return (
    <article data-tuto="ingenierie-iti-escale" className={`iti-escale ${ouvert ? 'is-ouvert' : ''} ${fini ? 'is-fini' : ''}`}>
      <button type="button" className="iti-ligne" onClick={onToggle} aria-expanded={ouvert}>
        <span className="iti-num">{fini ? '✓' : stop.n}</span>
        <span className="iti-qui">
          <b>{eng?.name ?? names.get(stop.engineer) ?? '?'}</b>
          <span className="muted"> · {eng?.system ?? ''}</span>
          <span className="iti-quoi">{resumeEscale(stop.tasks)}</span>
        </span>
        <span className="iti-marques">
          {unlock.length > 0 && <span className="pill warn">à débloquer</span>}
          {mats?.tone === 'bad' && <span className="pill bad">matériaux manquants</span>}
          {t.total > 0 && <span className="pill">{t.faits} / {t.total} faits</span>}
        </span>
        <span className="iti-al">+{al(stop.legAl)}</span>
        <span className="iti-fleche" aria-hidden="true">{ouvert ? '▾' : '▸'}</span>
      </button>
      {ouvert && (
        <div className="iti-corps">
          {eng?.base && <p className="small muted">{eng.base} · {Math.round(stop.arrivalLs ?? eng.arrivalLs ?? 0).toLocaleString('fr-FR')} sl de l’arrivée · {al(stop.cumulAl)} depuis le départ</p>}
          {unlock.length > 0 && (
            <div className="iti-bloc warn-bloc small">
              <b>À débloquer avant :</b>
              <ol className="notes">
                {unlock.map((s, i) => (
                  <li key={i}>
                    {s.text}
                    {(s.items || []).map((x, j) => <div key={j} className={x.tone}>{x.text}</div>)}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <ul className="iti-travaux">
            {t.lignes.map((l) => (
              <li key={l.cle} className={l.faits === l.nombre ? 'good' : ''}>
                <span className="task-mark">{l.faits === l.nombre ? '✓' : '☐'}</span>
                <span>{texteTravail(l)}</span>
                {l.nombre > 1 && l.faits > 0 && l.faits < l.nombre && <span className="muted small"> · {l.faits} / {l.nombre} faits</span>}
              </li>
            ))}
            {t.references.length > 0 && <li><span className="task-mark">☐</span><span>Monter le rang de cet ingénieur pour obtenir une référence (voir le détail)</span></li>}
          </ul>
          {aMonter > 0 && <p className="small warn">{aMonter} {aMonter > 1 ? 'modules ne sont pas encore montés' : 'module n’est pas encore monté'} sur le vaisseau : à acheter avant de venir.</p>}
          {mats && <p className={`small ${mats.tone}`}>{mats.tone === 'bad' ? mats.text.replace('Il te manquera', 'Manque') : 'Matériaux : tout est en stock ✓'}</p>}
          <div className="form-actions">
            <Link className="btn small" to={`/ingenierie/ingenieurs/${stop.engineer}`}>Fiche de l’ingénieur</Link>
            <button type="button" className="btn small btn-ghost" disabled={busy} onClick={() => onExclude(stop.engineer)}>Ne pas y passer</button>
          </div>
          <details className="iti-detail">
            <summary>Tout le détail (module par module, règles, rang, vaisseau, pourquoi lui)</summary>
            <StopCard stop={stop} result={result} live={live} names={names} engs={engs} labels={labels} rules={rules} busy={busy} onExclude={onExclude} />
          </details>
        </div>
      )}
    </article>
  );
}

/**
 * Onglet Itinéraire : les réglages sur une ligne (plans, départ, calcul), puis le résultat : les chiffres, le trajet
 * (une ligne par escale, détail au clic), ce qui se fait à distance, et ce que la région ne fait pas. Le calcul ne se
 * lance qu'au clic ; les cases faites et les manques sont à jour (GET /route).
 */
export default function RoutePage() {
  const [view, setView] = useState(null);
  const [list, setList] = useState(null);
  const [rules, setRules] = useState(new Map());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [unchecked, setUnchecked] = useState(() => new Set());
  const [start, setStart] = useState(null);
  const [engineerStart, setEngineerStart] = useState('');
  // Escales ouvertes ; tant que le joueur n’a rien touché : la prochaine à faire
  const [choix, setOuvertes] = useState(null);
  // Fiche « Chez l'ingénieur » : affichée en tête quand tu es à quai chez un ingénieur qui a des tâches
  const [visit, setVisit] = useState(null);
  useEffect(() => {
    engApi.visit().then(setVisit).catch(() => {});
  }, []);
  useEvent('engineering:visit', setVisit);

  const load = () => Promise.all([engApi.route(), engApi.engineers()])
    .then(([v, e]) => {
      setView(v);
      setList(e);
    })
    .catch((e) => setError(e.message));
  useEffect(() => {
    load();
    engApi.routeRules().then((r) => setRules(new Map(r.rules.map((x) => [x.id, x])))).catch(() => {});
  }, []);
  useEngineeringRefresh(load, { live: true });

  const names = useMemo(() => new Map((list?.engineers || []).map((e) => [e.id, e.name])), [list]);
  const engs = useMemo(() => new Map((list?.engineers || []).map((e) => [e.id, e])), [list]);

  if (!view || !list) return <p className="muted">{error || 'Chargement…'}</p>;
  const result = view.result;
  // Départ : le choix du joueur, sinon celui du dernier calcul, sinon sa position (ou Sol si elle est inconnue)
  const fromResult = result?.from?.kind;
  const kind = start ?? (fromResult && START_KINDS.includes(fromResult) ? fromResult : view.position ? 'position' : 'sol');
  const engStart = engineerStart || String(result?.from?.engineerId ?? list.engineers[0]?.id ?? '');
  const checkable = view.validated.filter((p) => !p.stale);
  const planIds = checkable.filter((p) => !unchecked.has(p.id)).map((p) => p.id);
  const exclude = result?.options?.exclude || [];
  const button = computeButton(view);
  const banner = bannerText(view, names);
  const notes = splitNotes(result?.notes || []);
  const excluded = excludedItems(exclude, names);
  const warnings = [...(view.warnings || []), ...(list.warnings || [])].filter((w, i, a) => a.findIndex((x) => x.file === w.file) === i);
  const live = view.live || {};
  const here = remoteHereText(live.remoteHere);
  const stops = allStops(result);
  const aDebloquer = stops.filter((s) => s.unlock).length;
  const distance = groupesDistance(result?.remote, live.done, names);
  const carte = carteTrajet(stops, { engs, done: live.done, depart: result?.from?.system ?? result?.positionAtCompute?.system ?? '', position: view.position });
  const prochaine = stops.find((s) => { const t = travaux(s.tasks, live.done); return t.faits < t.total || t.references.length > 0; });
  const ouvertes = choix ?? new Set(prochaine ? [prochaine.n] : []);

  const fromBody = () => (kind === 'engineer' ? { engineer: Number(engStart) } : kind);
  async function compute({ excludeIds = exclude, from = fromBody() } = {}) {
    setBusy(true);
    setError('');
    try {
      await engApi.computeRoute({ planIds, from, exclude: excludeIds });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const basculer = (set, id) => {
    const n = new Set(set);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  };
  const exclure = (id) => compute({ excludeIds: [...new Set([...exclude, id])] });

  return (
    <div className="page">
      {(visit?.modules?.length > 0 || visit?.reason === 'plan modifié') && (
        <section className="panel">
          <style>{VISIT_CSS}</style>
          <h2>{visitTitle(visit)}</h2>
          <VisitSheet state={visit} />
        </section>
      )}
      <section className="panel iti-reglages">
        <h2>{TITLE}</h2>
        {!view.validated.length ? (
          <p data-tuto="ingenierie-iti-plans">
            {NO_PLAN} <Link to="/vaisseaux">Mes vaisseaux</Link>
          </p>
        ) : (
          <div data-tuto="ingenierie-iti-plans" className="iti-plans">
            <span className="small muted">Plans :</span>
            {view.validated.map((p) => {
              const t = planCheckText(p);
              return (
                <label key={p.id} className={`check ${t.disabled ? 'muted' : ''}`}>
                  <input type="checkbox" disabled={t.disabled || busy} checked={!t.disabled && !unchecked.has(p.id)} onChange={() => setUnchecked((s) => basculer(s, p.id))} /> {t.text}
                  {t.note && <span className="warn small"> · {t.note}</span>}
                </label>
              );
            })}
          </div>
        )}
        <div className="iti-barre">
          <label data-tuto="ingenierie-iti-depart" className="iti-depart">
            <span className="small muted">Départ :</span>
            <select value={kind} disabled={busy} onChange={(e) => setStart(e.target.value)}>
              {START_KINDS.map((k) => <option key={k} value={k} disabled={k === 'position' && !view.position}>{startLabel(k, view.position)}</option>)}
            </select>
            {kind === 'engineer' && (
              <select value={engStart} disabled={busy} onChange={(e) => setEngineerStart(e.target.value)} aria-label="Ingénieur de départ">
                {[...list.engineers].sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((e) => <option key={e.id} value={e.id}>{engineerOptionText(e)}</option>)}
              </select>
            )}
          </label>
          <button data-tuto="ingenierie-iti-calculer" type="button" className={`btn ${button.primary ? 'btn-primary' : ''}`} disabled={busy || !planIds.length} onClick={() => compute()}>{button.label}</button>
          {busy && <span className="muted small">Calcul…</span>}
        </div>
        {!view.position && <p className="small warn">{UNKNOWN_POSITION}</p>}
        {excluded && (
          <p className="small">
            <span className="muted">Ingénieurs écartés :</span>{' '}
            {excluded.items.map((x) => (
              <span key={x.id} className="excluded-item">
                {x.name}{' '}
                <button type="button" className="btn small btn-ghost" disabled={busy} onClick={() => compute({ excludeIds: exclude.filter((id) => id !== x.id) })}>{x.action}</button>
              </span>
            ))}
          </p>
        )}
        {error && <p className="bad">{error}</p>}
      </section>

      {warnings.map((w) => <p key={w.file} className="alert alert-warning small">{storeWarningText(w)}</p>)}

      {result && (
        <>
          <section data-tuto="ingenierie-iti-resume" className="panel">
            <div className="iti-chiffres">
              <Chiffre valeur={stops.length} nom={stops.length > 1 ? 'escales' : 'escale'} />
              <Chiffre valeur={al(result.totalAl ?? 0)} nom="de trajet" />
              <Chiffre valeur={aDebloquer} nom={aDebloquer > 1 ? 'ingénieurs à débloquer' : 'ingénieur à débloquer'} ton={aDebloquer ? 'warn' : ''} />
              <Chiffre valeur={result.remote.length} nom={result.remote.length > 1 ? 'modules à distance' : 'module à distance'} />
              {result.impossible.length > 0 && <Chiffre valeur={result.impossible.length} nom="hors de portée" ton="bad" />}
            </div>
            {banner.here?.recompute && (
              <p className={banner.here.tone || ''}>
                {banner.here.text}{' '}
                <button type="button" className="btn small btn-primary" disabled={busy || !planIds.length} onClick={() => compute({ from: 'position' })}>Recalculer</button>
              </p>
            )}
            {banner.changes && <p className="warn small">{banner.changes}</p>}
            {notes.other.map((n, i) => <p key={i} className="small">{n}</p>)}
            {ifUnlockedText(result.ifUnlocked, names) && <p className="small accent">{ifUnlockedText(result.ifUnlocked, names)}</p>}
            <details className="iti-detail">
              <summary>Comment c’est calculé</summary>
              <p className="small muted">{banner.computed} {banner.note}</p>
              {orderText(result, names).map((t, i) => <p key={i} className="small muted">{t}</p>)}
              <p className="small muted">{NO_RECOMPUTE}</p>
              <p className="small muted">{LEGEND}</p>
            </details>
          </section>

          {stops.length > 0 && (
            <section className="panel mh-report iti-carte">
              <Sky />
              <RouteMap steps={carte.steps} progress={carte.progress} enRoute={carte.enRoute} legende={carte.legende} />
            </section>
          )}

          {result.parts.length > 0 && (
            <section className="panel">
              <h2>Le trajet</h2>
              <p className="small muted">Une ligne par escale, dans l’ordre. Un clic sur une escale montre ce qui s’y fait.</p>
              {result.parts.map((part, i) => {
                const t = partTitle(part, names);
                return (
                  <div key={`${part.kind}-${i}`} className="iti-partie">
                    {(result.parts.length > 1 || part.kind !== 'region') && <h3>{t.title}</h3>}
                    {part.kind === 'traversee' && notes.crossing.map((n, j) => <p key={j} className="small warn">{n}</p>)}
                    {part.stops.map((s) => (
                      <Escale key={s.n} stop={s} ouvert={ouvertes.has(s.n)} onToggle={() => setOuvertes(basculer(ouvertes, s.n))}
                        result={result} live={live} names={names} engs={engs} labels={list.labels} rules={rules} busy={busy} onExclude={exclure} />
                    ))}
                  </div>
                );
              })}
            </section>
          )}

          {result.remote.length > 0 && (
            <section data-tuto="ingenierie-iti-distance" className="panel">
              <h2>À distance, sans se déplacer</h2>
              <p className="small muted">Grâce aux modifications épinglées : depuis l’atelier à distance de n’importe quelle station. Les effets expérimentaux, eux, se posent chez l’ingénieur.</p>
              {here && <p className={`small ${here.tone}`}>{here.text}</p>}
              <ul className="iti-travaux">
                {distance.map((g) => (
                  <li key={g.cle} className={g.faits === g.nombre ? 'good' : ''}>
                    <span className="task-mark">{g.faits === g.nombre ? '✓' : '☐'}</span>
                    <span>{g.texte} <span className="muted small">· {g.quand}</span></span>
                    {g.nombre > 1 && g.faits > 0 && g.faits < g.nombre && <span className="muted small"> · {g.faits} / {g.nombre} faits</span>}
                  </li>
                ))}
              </ul>
              <details className="iti-detail">
                <summary>Tout le détail (module par module, conditions, réserves)</summary>
                <p className="small muted">{REMOTE_SUBTITLE}</p>
                <ul className="task-list small">
                  {result.remote.map((t) => {
                    const l = remoteLine(t, { result, live, names });
                    return (
                      <li key={t.id} className={l.state === 'fait' ? 'good' : ''}>
                        <span className="task-mark">{l.mark}</span> {l.text}
                        {l.state && <span className="muted"> · {l.state}</span>} <RuleBadges ids={l.rules} rules={rules} />
                        {l.caveat && <div className="muted">{l.caveat}</div>}
                        <div>{l.when}</div>
                        {l.check && <div className="warn">{l.check}</div>}
                        {warningLines([t], { result, names }).map((w, i) => <div key={i} className={w.tone}>{w.text}</div>)}
                      </li>
                    );
                  })}
                </ul>
              </details>
            </section>
          )}

          {result.impossible.length > 0 && (
            <section className="panel">
              <h2 className="bad">Hors de portée</h2>
              <p className="small muted">Ce que l’itinéraire ne couvre pas. Pour un grade proposé seulement à Colonia : baisser le grade dans le build, ou remettre l’ingénieur écarté.</p>
              <ul className="notes small">
                {result.impossible.map((x) => <li key={x.id}>{impossibleLine(x, result)}</li>)}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
