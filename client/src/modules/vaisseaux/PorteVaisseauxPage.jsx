// Porte-vaisseaux : où il est, son tritium, ce que coûte son entretien et combien de semaines le solde le paie, ses
// finances, sa soute. Tout vient du journal (module carrier, lu par son API) : le jeu n'écrit l'état complet qu'à
// l'ouverture de la gestion du porte-vaisseaux, d'où la date du relevé en tête.

import { useEffect, useRef, useState } from 'react';
import { api } from '../../core/api.js';
import { useEvent } from '../../core/stream.js';
import { cr, date, dateTime, int, time } from '../../core/format.js';
import NomSysteme from '../../core/NomSysteme.jsx';
import { accesTexte, cargaison, nomMarchandise, partsSoute, taxesMontrees, tonSemaines, tonTritium } from './porteurVue.js';

function Tuile({ titre, children }) {
  return (
    <section className="panel pv-tuile">
      <h3>{titre}</h3>
      {children}
    </section>
  );
}

export default function PorteVaisseauxPage() {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState('');
  const minuterie = useRef(null);
  const charger = () => api('/modules/carrier/fiche').then((d) => (setDonnees(d), setErreur(''))).catch((e) => setErreur(e.message));
  useEffect(() => {
    charger();
    return () => clearTimeout(minuterie.current);
  }, []);
  const plusTard = () => {
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(charger, 300);
  };
  useEvent('carrier:fiche', plusTard);
  useEvent('carrier:cargo', plusTard);

  if (!donnees) return <p className="muted">{erreur || 'Chargement…'}</p>;
  const c = donnees.carrier;
  if (!c) {
    return (
      <div className="page">
        <p className="muted">Aucun porte-vaisseaux dans les journaux. Ses chiffres arrivent à l’ouverture de sa gestion, en jeu.</p>
      </div>
    );
  }
  const { fuel, upkeep, finance, space } = c;
  const parts = partsSoute(space);
  const soute = cargaison(c.hold, space);
  const taxes = taxesMontrees(finance?.taxes);
  const payants = upkeep.services.filter((s) => s.cost > 0);
  return (
    <div className="page">
      {erreur && <p className="bad">{erreur}</p>}
      <header className="panel pv-tete">
        <div>
          <h2>{c.name || 'Porte-vaisseaux'}</h2>
          <p className="muted">{[c.callsign, `Accès : ${accesTexte(c.dockingAccess)}`].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="pv-ou">
          {c.location
            ? <p><span className="muted">Position</span> <b><NomSysteme nom={c.location.system} /></b>{c.location.body && <span className="muted"> · {c.location.body}</span>}</p>
            : <p className="muted">Position inconnue</p>}
          {c.jump && <p className="warn">Saut programmé vers <NomSysteme nom={c.jump.system} /> · départ {time(c.jump.departure)}</p>}
          {c.pendingDecommission && <p className="bad">Désarmement en cours</p>}
        </div>
        <p className="muted pv-releve" title="Le jeu n’écrit ces chiffres qu’à l’ouverture de la gestion du porte-vaisseaux">Relevé du {dateTime(c.statsAt)}</p>
      </header>

      <div className="pv-grille">
        <Tuile titre="Tritium">
          {fuel ? (
            <>
              <p className={`pv-gros ${tonTritium(fuel)}`}>{int(fuel.level)} <small>/ {int(fuel.capacity)} t</small></p>
              <div className="progress"><div className="progress-bar" style={{ width: `${Math.min(100, (fuel.level / fuel.capacity) * 100)}%` }} /></div>
              <dl className="kv">
                {fuel.jumps != null && <><dt>Autonomie</dt><dd>{int(fuel.jumps)} {fuel.jumps > 1 ? 'sauts' : 'saut'} de {int(fuel.jumpRange)} al · {int(fuel.range)} al en tout</dd></>}
                {fuel.maxJumpCost != null && <><dt>Saut de {int(fuel.jumpRange)} al</dt><dd>{int(fuel.maxJumpCost)} t</dd></>}
                {fuel.inCargo > 0 && <><dt>En soute (estimé)</dt><dd>{int(fuel.inCargo)} t</dd></>}
              </dl>
            </>
          ) : <p className="muted">Inconnu</p>}
        </Tuile>

        <Tuile titre="Entretien">
          <p className={`pv-gros ${tonSemaines(upkeep.weeks)}`}>{upkeep.weeks == null ? '—' : int(upkeep.weeks)} <small>{upkeep.weeks > 1 ? 'semaines payées' : 'semaine payée'}</small></p>
          <dl className="kv">
            {upkeep.paidUntil && <><dt>Payé jusqu’au</dt><dd>{date(upkeep.paidUntil)}</dd></>}
            <dt>Par semaine</dt><dd>{cr(upkeep.weekly)}</dd>
            <dt>Sauts de la semaine</dt><dd>{int(upkeep.jumpsThisWeek)}{upkeep.jumpsCost > 0 && ` · ${cr(upkeep.jumpsCost)}`}</dd>
            <dt>Prochain prélèvement</dt><dd>{dateTime(upkeep.nextPayment)} · {cr(upkeep.thisWeek)}</dd>
          </dl>
        </Tuile>

        <Tuile titre="Finances">
          {finance ? (
            <>
              <p className="pv-gros">{int(finance.balance)} <small>cr</small></p>
              <dl className="kv">
                <dt>Disponible</dt><dd>{cr(finance.available)}</dd>
                <dt>Réserve{finance.reservePercent != null && ` (${int(finance.reservePercent)} %)`}</dt><dd>{cr(finance.reserve)}</dd>
                {taxes.map((t) => <div key={t.nom} className="pv-paire"><dt>Taxe · {t.nom}</dt><dd>{int(t.taux)} %</dd></div>)}
              </dl>
            </>
          ) : <p className="muted">Inconnues</p>}
        </Tuile>

        <Tuile titre="Soute">
          {space?.total ? (
            <>
              <p className="pv-gros">{int(space.free)} <small>t libres sur {int(space.total)}</small></p>
              <div className="pv-barre" role="img" aria-label={parts.map((p) => `${p.nom} ${int(p.tonnes)} t`).join(', ')}>
                {parts.map((p) => <i key={p.id} className={`pv-${p.id}`} style={{ width: `${p.part * 100}%` }} />)}
              </div>
              <dl className="kv">
                {parts.map((p) => <div key={p.id} className="pv-paire"><dt><i className={`pv-pastille pv-${p.id}`} />{p.nom}</dt><dd>{int(p.tonnes)} t</dd></div>)}
              </dl>
            </>
          ) : <p className="muted">Inconnue</p>}
        </Tuile>
      </div>

      <div className="two-cols">
        <section className="panel pv-tuile">
          <h3>Services <small className="muted">par semaine</small></h3>
          <table className="pv-table">
            <tbody>
              <tr><td>Porte-vaisseaux</td><td /><td>{cr(upkeep.base)}</td></tr>
              {payants.map((s) => (
                <tr key={s.role}><td>{s.name}</td><td className={s.enabled ? 'muted' : 'warn'}>{s.enabled ? '' : 'En pause'}</td><td>{cr(s.cost)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><td>Total</td><td /><td>{cr(upkeep.weekly)}</td></tr></tfoot>
          </table>
        </section>

        <section className="panel pv-tuile">
          <h3>Marchandises</h3>
          {c.orders.length > 0 && (
            <table className="pv-table">
              <tbody>
                {c.orders.map((o) => (
                  <tr key={o.commodity}>
                    <td>{nomMarchandise(o.name)}</td>
                    <td className="muted">{o.buy != null ? `Achat de ${int(o.buy)} t` : `Vente de ${int(o.sell)} t`}{o.blackMarket ? ' · marché noir' : ''} · posé le {date(o.at)}</td>
                    <td>{cr(o.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {soute.lignes.length > 0 && (
            <table className="pv-table">
              <tbody>
                {soute.lignes.map((l) => <tr key={l.id}><td>{l.nom}</td><td /><td>{int(l.tonnes)} t</td></tr>)}
                {soute.inconnu > 0 && <tr><td className="muted">Non identifié</td><td /><td className="muted">{int(soute.inconnu)} t</td></tr>}
              </tbody>
            </table>
          )}
          {!c.orders.length && !soute.lignes.length && <p className="muted">{space?.cargo > 0 ? `${int(space.cargo)} t en soute, contenu inconnu.` : 'Soute vide.'}</p>}
          {soute.lignes.length > 0 && <p className="muted pv-note">Contenu estimé d’après les transferts et les échanges du journal.</p>}
        </section>
      </div>
    </div>
  );
}
