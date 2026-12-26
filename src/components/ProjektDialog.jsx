import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { bestaetigen, istDesktop, loadDemo, newProject, setState, toast, useStore } from '../store.js';
import { dateiOeffnen } from '../datei.js';
import { jetztSpeichern, projektOeffnen, vergessen } from '../sync.js';
import { IconKreuz } from './icons.jsx';

/**
 * Die Projekte auf dem Server.
 *
 * Bis 0.x lag ein Grundriss nur im Browser, in dem er gezeichnet wurde. Hier
 * liegt jetzt, was einem Konto gehört: von jedem Gerät erreichbar, im
 * Hintergrund gespeichert, teilbar.
 */
const flaeche = (cm2) => `${(cm2 / 10000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} m²`;
const datum = (ms) =>
  new Date(ms).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ProjektDialog() {
  const offen = useStore((s) => s.projekteOffen);
  const aktuell = useStore((s) => s.serverProjekt);
  const projektName = useStore((s) => s.project.name);
  const [liste, setListe] = useState(null);
  const [fehler, setFehler] = useState('');
  const desktop = useStore((s) => istDesktop(s));
  const ablage = desktop ? 'auf diesem Mac' : 'auf dem Server';

  const laden = useCallback(() => {
    api('/api/projects')
      .then(setListe)
      .catch((e) => setFehler(e.message));
  }, []);

  useEffect(() => {
    if (!offen) return;
    setFehler('');
    laden();
  }, [offen, laden]);

  if (!offen) return null;
  const schliessen = () => setState({ projekteOffen: false });

  async function oeffnen(p) {
    try {
      await projektOeffnen(p.id);
      toast(`„${p.name}“ geöffnet.`);
      schliessen();
    } catch (e) {
      setFehler(e.message);
    }
  }

  async function aktuellesSpeichern() {
    try {
      await jetztSpeichern();
      toast(desktop ? 'Gespeichert.' : 'Auf dem Server gespeichert.');
      laden();
    } catch (e) {
      setFehler(e.message);
    }
  }

  async function loeschen(p) {
    if (!(await bestaetigen(`Projekt „${p.name}“ endgültig löschen?`, 'Löschen'))) return;
    try {
      await api(`/api/projects/${p.id}`, { methode: 'DELETE' });
      if (aktuell?.id === p.id) {
        setState({ serverProjekt: null, speicherstand: null });
        vergessen();
      }
      laden();
    } catch (e) {
      setFehler(e.message);
    }
  }

  async function importieren() {
    setFehler('');
    try {
      const datei = await dateiOeffnen(['planr', 'json']);
      if (!datei) return;
      const res = await fetch(`/api/import?name=${encodeURIComponent(datei.name.replace(/\.(planr\.)?json$|\.planr$/i, ''))}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-Requested-With': 'planr', 'Content-Type': 'application/json' },
        body: datei.text,
      });
      const antwort = await res.json().catch(() => ({}));
      if (!res.ok) {
        const maengel = antwort.issues?.length ? `: ${antwort.issues.slice(0, 3).join('; ')}` : '';
        throw new Error((antwort.error || 'Import fehlgeschlagen') + maengel);
      }
      await projektOeffnen(antwort.id);
      toast(`„${antwort.name}“ importiert.`);
      schliessen();
    } catch (e) {
      setFehler(e.message);
    }
  }

  return (
    <div className="dialog-grund" onPointerDown={schliessen}>
      <div className="dialog projekt-dialog" onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="Projekte">
        <header>
          <h2>Projekte</h2>
          <button type="button" className="symbolknopf" onClick={schliessen} title="Schließen" aria-label="Schließen">
            <IconKreuz />
          </button>
        </header>

        <div className="knopfgruppe">
          {!aktuell && (
            <button type="button" className="knopf primaer" onClick={aktuellesSpeichern}>
              „{projektName}“ {ablage} speichern
            </button>
          )}
          <button
            type="button"
            className="knopf"
            onClick={() => {
              newProject();
              setState({ serverProjekt: null, speicherstand: null });
              vergessen();
              schliessen();
            }}
          >
            Neues Projekt
          </button>
          <button
            type="button"
            className="knopf"
            onClick={() => {
              loadDemo();
              setState({ serverProjekt: null, speicherstand: null });
              vergessen();
              schliessen();
            }}
          >
            Beispielhaus
          </button>
          <button type="button" className="knopf" onClick={importieren}>
            .planr importieren
          </button>
        </div>

        {fehler && <p className="fehler" role="alert">{fehler}</p>}
        {liste === null && !fehler && <p className="leise-text">Lädt …</p>}

        {liste && !liste.length && <p className="leer">Noch keine Projekte {ablage}.</p>}
        {liste?.length > 0 && (
          <ul className="liste">
            {liste.map((p) => (
              <li key={p.id} className={aktuell?.id === p.id ? 'aktuell' : ''}>
                <button type="button" className="liste-oeffnen" onClick={() => oeffnen(p)}>
                  <strong>{p.name}</strong>
                  <span className="liste-angaben">
                    {p.rooms} {p.rooms === 1 ? 'Raum' : 'Räume'} · {flaeche(p.areaCm2)} · {datum(p.updatedAt)}
                    {p.geteilt ? ' · geteilt' : ''}
                    {!p.eigen && p.besitzer ? ` · gehört ${p.besitzer}` : ''}
                  </span>
                </button>
                <span className="liste-aktionen">
                  <button type="button" className="knopf leise klein gefahr" onClick={() => loeschen(p)}>
                    Löschen
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
