import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { serverDateiSpeichern } from '../datei.js';
import { bestaetigen, getState, setState, toast, useStore } from '../store.js';
import SSOEinstellungen from './SSOEinstellungen.jsx';
import { IconKreuz } from './icons.jsx';

/**
 * Das eigene Konto und, für Administratoren, die Verwaltung der Instanz.
 *
 * Profil: Name und Passwort. Daten: alles herunterladen, Konto löschen --
 * beides verlangt die DSGVO, und beides soll ohne Umweg über eine E-Mail an
 * den Betreiber gehen. Verwaltung: Konten, rechtliche Texte, Sicherung.
 */
export default function KontoDialog() {
  const offen = useStore((s) => s.kontoOffen);
  const konto = useStore((s) => s.auth?.konto);
  const [reiter, setReiter] = useState('profil');

  if (!offen || !konto) return null;
  const admin = konto.rolle === 'admin';
  const schliessen = () => setState({ kontoOffen: false });

  const reiterListe = [
    ['profil', 'Profil'],
    ['daten', 'Meine Daten'],
    ...(admin ? [['konten', 'Konten'], ['sso', 'Anmeldung (SSO)'], ['rechtliches', 'Rechtliches'], ['sicherung', 'Sicherung']] : []),
  ];

  return (
    <div className="dialog-grund" onPointerDown={schliessen}>
      <div className="dialog breit" onPointerDown={(e) => e.stopPropagation()} role="dialog" aria-label="Konto">
        <header>
          <h2>Konto</h2>
          <button type="button" className="symbolknopf" onClick={schliessen} title="Schließen" aria-label="Schließen">
            <IconKreuz />
          </button>
        </header>
        <div className="reiter" role="tablist">
          {reiterListe.map(([id, titel]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={reiter === id}
              className={reiter === id ? 'aktiv' : ''}
              onClick={() => setReiter(id)}
            >
              {titel}
            </button>
          ))}
        </div>
        <div className="dialog-inhalt">
          {reiter === 'profil' && <Profil konto={konto} />}
          {reiter === 'daten' && <MeineDaten konto={konto} />}
          {reiter === 'konten' && admin && <Konten eigeneId={konto.id} />}
          {reiter === 'sso' && admin && <SSOEinstellungen />}
          {reiter === 'rechtliches' && admin && <RechtlicheTexte />}
          {reiter === 'sicherung' && admin && <Sicherung />}
        </div>
      </div>
    </div>
  );
}

async function statusNeu() {
  setState({ auth: await api('/api/status') });
}

function Profil({ konto }) {
  const [name, setName] = useState(konto.name);
  const [alt, setAlt] = useState('');
  const [neu, setNeu] = useState('');
  const [meldung, setMeldung] = useState('');

  async function nameSpeichern(e) {
    e.preventDefault();
    try {
      await api('/api/konto', { methode: 'PATCH', daten: { name } });
      await statusNeu();
      toast('Name gespeichert');
    } catch (err) {
      setMeldung(err.message);
    }
  }

  async function passwortSpeichern(e) {
    e.preventDefault();
    try {
      await api('/api/konto/passwort', { methode: 'POST', daten: { alt, neu } });
      setAlt('');
      setNeu('');
      setMeldung('');
      toast('Passwort geändert. Andere Sitzungen wurden abgemeldet.');
    } catch (err) {
      setMeldung(err.message);
    }
  }

  async function abmelden() {
    await api('/api/abmeldung', { methode: 'POST' }).catch(() => {});
    // Mit SSO auch beim Anbieter abmelden, sonst ist man beim nächsten Klick
    // auf „Mit SSO anmelden“ ohne Rückfrage wieder drin.
    window.location.href = getState().auth?.sso ? '/sso/abmelden' : '/';
  }

  return (
    <>
      <section className="abschnitt">
        <h3>Angaben</h3>
        <dl className="angaben">
          <dt>E-Mail-Adresse</dt>
          <dd>{konto.email}</dd>
          <dt>Rolle</dt>
          <dd>{konto.rolle === 'admin' ? 'Administrator' : 'Nutzer'}</dd>
        </dl>
        <form className="formular" onSubmit={nameSpeichern}>
          <div className="feld-zeile">
            <label className="feld">
              Anzeigename
              <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            </label>
            <button type="submit" className="knopf">Speichern</button>
          </div>
        </form>
      </section>
      <section className="abschnitt">
        <h3>Passwort</h3>
        <form className="formular" onSubmit={passwortSpeichern}>
          <div className="feld-reihe">
            <label className="feld">
              Bisheriges Passwort
              <input type="password" autoComplete="current-password" value={alt} onChange={(e) => setAlt(e.target.value)} required />
            </label>
            <label className="feld">
              Neues Passwort
              <input type="password" autoComplete="new-password" minLength={10} value={neu} onChange={(e) => setNeu(e.target.value)} required />
              <span className="feld-hilfe">Mindestens 10 Zeichen.</span>
            </label>
          </div>
          <div className="knopfgruppe">
            <button type="submit" className="knopf">Passwort ändern</button>
          </div>
        </form>
        {meldung && <p className="fehler" role="alert">{meldung}</p>}
      </section>
      <section className="abschnitt">
        <div className="abschnitt-kopf">
          <h3>Sitzung</h3>
          <button type="button" className="knopf" onClick={abmelden}>
            Abmelden
          </button>
        </div>
      </section>
    </>
  );
}

function MeineDaten({ konto }) {
  const [passwort, setPasswort] = useState('');
  const [fehler, setFehler] = useState('');

  async function loeschen(e) {
    e.preventDefault();
    if (!(await bestaetigen('Konto und alle eigenen Projekte endgültig löschen? Das lässt sich nicht rückgängig machen.', 'Endgültig löschen'))) return;
    try {
      await api('/api/konto', { methode: 'DELETE', daten: { passwort } });
      window.location.href = '/';
    } catch (err) {
      setFehler(err.message);
    }
  }

  return (
    <>
      <section className="abschnitt">
        <h3>Daten herunterladen</h3>
        <p className="leise-text">Deine Kontoangaben und alle Projekte, die dir gehören, samt Grundriss als eine JSON-Datei.</p>
        <button type="button" className="knopf" onClick={() => serverDateiSpeichern('/api/konto/export', 'planr-daten.json')}>
          Herunterladen
        </button>
      </section>
      <section className="abschnitt">
        <h3>Konto löschen</h3>
        <p className="leise-text">
          Löscht das Konto {konto.email} und alle Projekte, die ihm gehören. Freigabe-Links auf diese Projekte werden
          ungültig.
        </p>
        <form className="formular" onSubmit={loeschen}>
          <div className="feld-zeile">
            <label className="feld">
              Passwort zur Bestätigung
              <input type="password" autoComplete="current-password" value={passwort} onChange={(e) => setPasswort(e.target.value)} required />
            </label>
            <button type="submit" className="knopf gefahr">
              Konto löschen
            </button>
          </div>
        </form>
        {fehler && <p className="fehler" role="alert">{fehler}</p>}
      </section>
    </>
  );
}

function Konten({ eigeneId }) {
  const [liste, setListe] = useState([]);
  const [fehler, setFehler] = useState('');
  const [neu, setNeu] = useState({ email: '', name: '', passwort: '', rolle: 'nutzer' });
  const [anlegenOffen, setAnlegenOffen] = useState(false);

  const laden = useCallback(() => {
    api('/api/admin/konten')
      .then(setListe)
      .catch((e) => setFehler(e.message));
  }, []);
  useEffect(laden, [laden]);

  async function anlegen(e) {
    e.preventDefault();
    setFehler('');
    try {
      await api('/api/admin/konten', { methode: 'POST', daten: neu });
      setNeu({ email: '', name: '', passwort: '', rolle: 'nutzer' });
      setAnlegenOffen(false);
      toast('Konto angelegt. Gib das Passwort auf sicherem Weg weiter.');
      laden();
    } catch (err) {
      setFehler(err.message);
    }
  }

  async function aendern(k, daten) {
    setFehler('');
    try {
      await api(`/api/admin/konten/${k.id}`, { methode: 'PATCH', daten });
      laden();
    } catch (err) {
      setFehler(err.message);
    }
  }

  async function passwortSetzen(k) {
    const pw = window.prompt(`Neues Passwort für ${k.email} (mindestens 10 Zeichen):`);
    if (!pw) return;
    await aendern(k, { passwort: pw });
    toast('Passwort gesetzt, alle Sitzungen des Kontos beendet');
  }

  async function loeschen(k) {
    const behalten = window.confirm(
      `Konto ${k.email} löschen?\n\nOK: Seine ${k.projekte} Projekt(e) gehen an dich über.\nAbbrechen: nichts tun.`,
    );
    if (!behalten) return;
    try {
      await api(`/api/admin/konten/${k.id}`, { methode: 'DELETE' });
      laden();
    } catch (err) {
      setFehler(err.message);
    }
  }

  return (
    <section className="abschnitt">
      <div className="abschnitt-kopf">
        <h3>Konten</h3>
        {!anlegenOffen && (
          <button type="button" className="knopf" onClick={() => setAnlegenOffen(true)}>
            Konto anlegen
          </button>
        )}
      </div>
      {anlegenOffen && (
        <div className="karte">
          <form className="formular" onSubmit={anlegen}>
            <h3>Konto anlegen</h3>
            <div className="feld-reihe">
              <label className="feld">
                E-Mail-Adresse
                <input type="email" autoComplete="off" required autoFocus value={neu.email} onChange={(e) => setNeu({ ...neu, email: e.target.value })} />
              </label>
              <label className="feld">
                Anzeigename
                <input maxLength={40} value={neu.name} onChange={(e) => setNeu({ ...neu, name: e.target.value })} />
              </label>
              <label className="feld">
                Anfangspasswort
                <input type="password" autoComplete="new-password" minLength={10} required value={neu.passwort} onChange={(e) => setNeu({ ...neu, passwort: e.target.value })} />
                <span className="feld-hilfe">Mindestens 10 Zeichen.</span>
              </label>
              <label className="feld">
                Rolle
                <select value={neu.rolle} onChange={(e) => setNeu({ ...neu, rolle: e.target.value })}>
                  <option value="nutzer">Nutzer</option>
                  <option value="admin">Administrator</option>
                </select>
              </label>
            </div>
            <div className="knopfgruppe">
              <button type="submit" className="knopf primaer">
                Anlegen
              </button>
              <button type="button" className="knopf leise" onClick={() => setAnlegenOffen(false)}>
                Abbrechen
              </button>
            </div>
          </form>
        </div>
      )}
      {fehler && <p className="fehler" role="alert">{fehler}</p>}
      <table className="tabelle konten">
        <thead>
          <tr>
            <th>Konto</th>
            <th>Rolle</th>
            <th>Zustand</th>
            <th className="zahl">Projekte</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {liste.map((k) => (
            <tr key={k.id}>
              <td>
                <strong>{k.name}</strong>
                <small>{k.email}</small>
              </td>
              <td>
                <select
                  className="eingabe schmal"
                  value={k.rolle}
                  disabled={k.id === eigeneId}
                  onChange={(e) => aendern(k, { rolle: e.target.value })}
                  aria-label={`Rolle von ${k.email}`}
                >
                  <option value="nutzer">Nutzer</option>
                  <option value="admin">Administrator</option>
                </select>
              </td>
              <td>
                <span className={`pille ${k.gesperrt ? 'schlecht' : 'gut'}`}>{k.gesperrt ? 'gesperrt' : 'aktiv'}</span>
              </td>
              <td className="zahl" data-titel="Projekte">{k.projekte}</td>
              <td>
                {k.id !== eigeneId && (
                  <span className="liste-aktionen">
                    <button type="button" className="knopf leise klein" onClick={() => aendern(k, { gesperrt: !k.gesperrt })}>
                      {k.gesperrt ? 'Entsperren' : 'Sperren'}
                    </button>
                    <button type="button" className="knopf leise klein" onClick={() => passwortSetzen(k)}>
                      Passwort
                    </button>
                    <button type="button" className="knopf leise klein gefahr" onClick={() => loeschen(k)}>
                      Löschen
                    </button>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function RechtlicheTexte() {
  const [welcher, setWelcher] = useState('impressum');
  const [text, setText] = useState('');
  const [eigen, setEigen] = useState(false);
  const [fehler, setFehler] = useState('');

  useEffect(() => {
    setFehler('');
    api(`/api/rechtliches/${welcher}`)
      .then((r) => {
        setText(r.text);
        setEigen(r.eigen);
      })
      .catch((e) => setFehler(e.message));
  }, [welcher]);

  async function speichern() {
    try {
      const r = await api(`/api/rechtliches/${welcher}`, { methode: 'PUT', daten: { text } });
      setText(r.text);
      setEigen(r.eigen);
      await statusNeu();
      toast('Gespeichert');
    } catch (e) {
      setFehler(e.message);
    }
  }

  return (
    <section className="abschnitt">
      <div className="umschalter">
        <button type="button" className={welcher === 'impressum' ? 'aktiv' : ''} onClick={() => setWelcher('impressum')}>
          Impressum
        </button>
        <button type="button" className={welcher === 'datenschutz' ? 'aktiv' : ''} onClick={() => setWelcher('datenschutz')}>
          Datenschutzerklärung
        </button>
      </div>
      <p className="leise-text">
        {welcher === 'impressum'
          ? 'Pflichtangaben nach § 5 DDG: Name und Anschrift, Kontakt, ggf. Registergericht und USt-IdNr.'
          : eigen
            ? 'Eigener Text ist hinterlegt. Leeren und speichern stellt die Vorlage wieder her.'
            : 'Das ist die mitgelieferte Vorlage. Sie beschreibt, was Planr verarbeitet, prüfe und ergänze sie.'}
      </p>
      <textarea className="eingabe rechts-editor" aria-label={welcher === 'impressum' ? 'Impressum' : 'Datenschutzerklärung'} value={text} onChange={(e) => setText(e.target.value)} rows={14} />
      {fehler && <p className="fehler" role="alert">{fehler}</p>}
      <button type="button" className="knopf primaer" onClick={speichern}>
        Speichern
      </button>
    </section>
  );
}

function Sicherung() {
  return (
    <section className="abschnitt">
      <h3>Datensicherung</h3>
      <p className="leise-text">
        Lädt das gesamte Datenverzeichnis als tar.gz herunter: Projekte, Konten, rechtliche Texte. Sitzungen sind nicht
        enthalten: nach dem Einspielen meldet sich jeder neu an.
      </p>
      <p className="leise-text">
        Zum Wiederherstellen den Dienst stoppen, das Archiv in das Datenverzeichnis entpacken (Volume <code>/data</code>)
        und den Dienst starten.
      </p>
      <button type="button" className="knopf primaer" onClick={() => serverDateiSpeichern('/api/admin/sicherung', 'planr-sicherung.tar.gz')}>
        Sicherung herunterladen
      </button>
    </section>
  );
}
