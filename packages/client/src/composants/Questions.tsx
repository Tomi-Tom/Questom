/**
 * « Les questions » : les familles écrites à la main, et les thèmes de la réserve. On voit
 * combien il y en a et un exemple, jamais la liste : la lire gâcherait la soirée.
 */
import { lireModele, type Options } from '@questom/engine';
import { useMemo, useState } from 'react';

import { typo } from '../lib/textes.js';
import { Bouton } from './Bouton.js';
import { Case, Coche } from './Choix.js';
import { Feuillet } from './Feuillet.js';
import { useReserve } from './Reglages.js';

type Reserve = NonNullable<ReturnType<typeof useReserve>>;
type SurOptions = ((o: Options) => void) | undefined;

const plat = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function Questions({ options, surOptions, surFermer }: { options: Options; surOptions?: SurOptions; surFermer: () => void }) {
  const m = useReserve();
  return (
    <Feuillet titre="Les questions" className="grand" surFermer={surFermer} pied={<Bouton onClick={surFermer}>{surOptions ? 'Garder ces questions' : 'Fermer'}</Bouton>}>
      {m ? <Classeur m={m} options={options} surOptions={surOptions} /> : <p className="aide">On va chercher les questions…</p>}
    </Feuillet>
  );
}

function Classeur({ m, options: o, surOptions }: { m: Reserve; options: Options; surOptions: SurOptions }) {
  const lecture = !surOptions;
  const familles = m.famillesDe(o);
  const mettreFamille = (id: string, oui: boolean) => {
    const l = m.FAMILLES.map((f) => f.id).filter((f) => (f === id ? oui : familles.includes(f)));
    // Tout décocher ne veut rien dire : on revient au départ, sans les piquantes.
    const depart = l.length === 0 || (l.length === m.FAMILLES.length - 1 && !l.includes(m.PIQUANT));
    surOptions?.({ ...o, familles: depart ? [] : l });
  };
  return (
    <div className="classeur">
      <section>
        <h3>Écrites à la main</h3>
        <p className="aide">{typo(o.source === 'reserve' ? 'Tes réglages ne prennent que la réserve : ces questions ne sortiront pas.' : 'Chacune a deux versions. Une question sortie ne revient pas de la soirée.')}</p>
        <ul className="familles">
          {m.FAMILLES.map((f) => (
            <li key={f.id}>
              <Case titre={`${f.nom} (${f.nombre})`} aide={typo(f.aide)} valeur={familles.includes(f.id)} bloque={lecture} surChoix={(v) => mettreFamille(f.id, v)} />
            </li>
          ))}
        </ul>
        <Exemple m={m} />
      </section>
      <section>
        <h3>Tirées de la réserve</h3>
        <p className="aide">{typo(o.source === 'ecrites' ? 'Tes réglages ne prennent que les questions écrites : ces mots ne sortiront pas.' : 'Une phrase à trou, deux mots voisins : l’un pour la table, l’autre pour l’imposteur.')}</p>
        <Themes m={m} options={o} surOptions={surOptions} />
      </section>
    </div>
  );
}

/** Une question au hasard, une seule version : assez pour voir le ton, pas assez pour tricher. */
function Exemple({ m }: { m: Reserve }) {
  const [e, setE] = useState<string | null>(null);
  const tirer = () => {
    const l = m.ECRITES.filter((x) => x.famille !== m.PIQUANT);
    setE(lireModele(l[Math.floor(Math.random() * l.length)]!.modele, 0));
  };
  return (
    <div className="exemple">
      <Bouton genre="etiquette" onClick={tirer}>
        {e ? 'Un autre exemple' : 'Voir un exemple'}
      </Bouton>
      {e && <p role="status">{typo(e)}</p>}
    </div>
  );
}

function Themes({ m, options: o, surOptions }: { m: Reserve; options: Options; surOptions: SurOptions }) {
  const [cherche, setCherche] = useState('');
  const coches = useMemo(() => new Set(m.themesDe(o)), [m, o]);
  const tous = useMemo(() => m.RAYONS.flatMap((r) => r.themes), [m]);
  const total = tous.reduce((n, t) => n + (coches.has(t.id) ? t.nombre : 0), 0);
  const cocher = (ids: readonly string[], oui: boolean) => {
    const s = new Set(coches);
    for (const id of ids) if (oui) s.add(id); else s.delete(id);
    const l = tous.map((t) => t.id).filter((id) => s.has(id));
    const depart = l.length === 0 || (l.length === m.THEMES_DEPART.length && l.every((id) => m.THEMES_DEPART.includes(id)));
    surOptions?.({ ...o, themes: depart ? [] : l });
  };
  const q = plat(cherche.trim());
  const rayons = m.RAYONS.map((r) => ({ ...r, themes: q ? r.themes.filter((t) => plat(t.nom).includes(q)) : r.themes })).filter((r) => r.themes.length > 0);
  return (
    <div className="rayonnage">
      <p className="total">
        <strong>{total.toLocaleString('fr-FR')}</strong> paires de mots, dans {coches.size} thème{coches.size > 1 ? 's' : ''}.
      </p>
      <label className="recherche">
        <span>Chercher un thème</span>
        <input type="search" value={cherche} onChange={(e) => setCherche(e.target.value)} placeholder="desserts, dinosaures, Noël" autoComplete="off" />
      </label>
      {surOptions && o.themes.length > 0 && (
        <button type="button" className="lien" onClick={() => surOptions({ ...o, themes: [] })}>
          Revenir aux thèmes de tous les jours
        </button>
      )}
      {rayons.length === 0 && <p className="aide">Aucun thème à ce nom. Essaie un mot plus court.</p>}
      {rayons.map((r) => {
        const pris = r.themes.filter((t) => coches.has(t.id)).length;
        return (
          <details key={r.id} className="rayon" open={q !== '' || undefined}>
            <summary>
              <strong>{r.nom}</strong>
              <span>
                {pris} sur {r.themes.length}
              </span>
            </summary>
            {surOptions && !q && (
              <button type="button" className="lien" onClick={() => cocher(r.themes.map((t) => t.id), pris < r.themes.length)}>
                {pris < r.themes.length ? 'Tout cocher' : 'Tout décocher'}
              </button>
            )}
            <ul>
              {r.themes.map((t) => (
                <li key={t.id}>
                  <label className="case">
                    <input type="checkbox" checked={coches.has(t.id)} disabled={!surOptions} onChange={(e) => cocher([t.id], e.target.checked)} />
                    <Coche />
                    <span>
                      {typo(t.nom)}
                      <small>{t.nombre} paires</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
