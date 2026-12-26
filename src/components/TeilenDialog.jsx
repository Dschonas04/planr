import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { serverDateiSpeichern } from '../datei.js';
import { istDesktop, setState, toast, useStore } from '../store.js';
import { jetztSpeichern } from '../sync.js';
import { IconKreuz } from './icons.jsx';

/**
 * Teilen und Export über den Server.
 *
 * Ein Freigabe-Link zeigt den Grundriss nur lesend, ohne Anmeldung, und lässt
 * sich jederzeit zurückziehen. Die Exporte rechnet der Server -- DXF für CAD,
 * PNG in hoher Auflösung, SVG in Millimetern, .planr zum Weitergeben.
 */
export default function TeilenDialog() {
  const offen = useStore((s) => s.teilenOffen);
  const projekt = useStore((s) => s.serverProjekt);
  const desktop = useStore((s) => istDesktop(s));
  const [token, setToken] = useState(null);
  const [fehler, setFehler] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!offen || !projekt) return;
    setFehler('');
    setToken(null);
    api(`/api/projects/${projekt.id}`)
      .then(({ meta }) => setToken(meta.shareToken || ''))
      .catch((e) => setFehler(e.message));
  }, [offen, projekt?.id]);

  if (!offen) return null;
  const schliessen = () => setState({ teilenOffen: false });

  if (!projekt) {
    return (
      <div className="dialog-grund" onPointerDown={schliessen}>
        <div className="dialog" onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="Teilen">
          <header>
            <h2>Teilen und exportieren</h2>
            <button type="button" className="symbolknopf" onClick={schliessen} title="Schließen" aria-label="Schließen">
              <IconKreuz />
            </button>
          </header>
          <p className="leise-text">Teilen und die Exporte des Servers gibt es für Projekte, die auf dem Server liegen.</p>
          <button
            type="button"
            className="knopf primaer"
            onClick={() => jetztSpeichern().then(() => toast('Auf dem Server gespeichert.')).catch(() => {})}
          >
            Jetzt auf dem Server speichern
          </button>
        </div>
      </div>
    );
  }

  const link = token ? `${location.origin}/#/geteilt/${token}` : '';

  async function freigabe(erstellen) {
    setBusy(true);
    setFehler('');
    try {
      if (erstellen) {
        const r = await api(`/api/projects/${projekt.id}/share`, { methode: 'POST' });
        setToken(r.token);
      } else {
        await api(`/api/projects/${projekt.id}/share`, { methode: 'DELETE' });
        setToken('');
        toast('Link zurückgezogen.');
      }
      setState({ serverProjekt: { ...projekt, geteilt: erstellen } });
    } catch (e) {
      setFehler(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function exportieren(format) {
    // Vor dem Export den aktuellen Stand schreiben, sonst exportiert der
    // Server die Fassung von vor zwei Sekunden.
    await jetztSpeichern().catch(() => {});
    const endung = format === 'planr' ? 'planr' : format;
    await serverDateiSpeichern(`/api/projects/${projekt.id}/${format}`, `${projekt.name || 'plan'}.${endung}`);
  }

  return (
    <div className="dialog-grund" onPointerDown={schliessen}>
      <div className="dialog" onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="Teilen">
        <header>
          <h2>„{projekt.name}“ {desktop ? 'exportieren' : 'teilen'}</h2>
          <button type="button" className="symbolknopf" onClick={schliessen} title="Schließen" aria-label="Schließen">
            <IconKreuz />
          </button>
        </header>
        {fehler && <p className="fehler" role="alert">{fehler}</p>}

        {!desktop && <section className="abschnitt">
          <div>
            <h3>Link zum Ansehen</h3>
            <p className="leise-text">Zeigt den Grundriss samt 3D-Ansicht, ohne Anmeldung und ohne Änderungsmöglichkeit.</p>
          </div>
          {token === null ? (
            <p className="leise-text">Lädt …</p>
          ) : token ? (
            <div className="freigabe-link knopfgruppe">
              <input className="eingabe" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Freigabe-Link" />
              <button
                type="button"
                className="knopf"
                onClick={() =>
                  navigator.clipboard
                    .writeText(link)
                    .then(() => toast('Link kopiert.'))
                    .catch(() => toast('Kopieren nicht möglich, Link bitte markieren.', 'error'))
                }
              >
                Kopieren
              </button>
              <button type="button" className="knopf gefahr" disabled={busy} onClick={() => freigabe(false)}>
                Zurückziehen
              </button>
            </div>
          ) : (
            <button type="button" className="knopf primaer" disabled={busy} onClick={() => freigabe(true)}>
              Link erstellen
            </button>
          )}
        </section>}

        <section className="abschnitt">
          <div>
            <h3>Exportieren</h3>
            <p className="leise-text">PDF maßstäblich mit Plankopf, DXF für CAD, PNG in 2000 px, SVG in Millimetern, .planr zum Weitergeben.</p>
          </div>
          <div className="freigabe-link knopfgruppe">
            <button type="button" className="knopf" onClick={() => setState({ teilenOffen: false, pdfOffen: true })}>PDF-Plan</button>
            <button type="button" className="knopf" onClick={() => exportieren('dxf')}>DXF</button>
            <button type="button" className="knopf" onClick={() => exportieren('png')}>PNG</button>
            <button type="button" className="knopf" onClick={() => exportieren('svg')}>SVG</button>
            <button type="button" className="knopf" onClick={() => exportieren('planr')}>.planr</button>
          </div>
        </section>
      </div>
    </div>
  );
}
