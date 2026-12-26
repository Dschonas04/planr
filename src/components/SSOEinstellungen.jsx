import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { setState, toast } from '../store.js';

/**
 * Anmeldung per SSO (OpenID Connect, z. B. Keycloak). Nur für Administratoren.
 *
 * Wer sich beim Anbieter anmeldet, landet im Planr-Konto mit derselben,
 * vom Anbieter bestätigten E-Mail-Adresse; gibt es keines, wird es angelegt.
 * Die Anmeldung mit Passwort bleibt daneben bestehen.
 */
export default function SSOEinstellungen() {
  const [stand, setStand] = useState(null);
  const [k, setK] = useState({ aktiv: false, aussteller: '', clientId: '', adresse: '', erlaubt: '' });
  const [geheimnis, setGeheimnis] = useState('');
  const [meldung, setMeldung] = useState(null);

  useEffect(() => {
    api('/api/sso/einstellungen')
      .then((s) => {
        setStand(s);
        setK(s.einstellung);
      })
      .catch((e) => setMeldung({ text: e.message, schlecht: true }));
  }, []);

  async function speichern(e) {
    e.preventDefault();
    try {
      const s = await api('/api/sso/einstellungen', { methode: 'PUT', daten: { ...k, geheimnis } });
      setStand(s);
      setGeheimnis('');
      setMeldung(null);
      setState({ auth: await api('/api/status') });
      toast('Gespeichert');
    } catch (err) {
      setMeldung({ text: err.message, schlecht: true });
    }
  }

  async function testen() {
    setMeldung({ text: 'Prüfe …' });
    try {
      const t = await api('/api/sso/testen', { methode: 'POST', daten: { aussteller: k.aussteller } });
      setMeldung({ text: t.meldung, schlecht: !t.ok });
    } catch (err) {
      setMeldung({ text: err.message, schlecht: true });
    }
  }

  const feld = (name) => ({ value: k[name], onChange: (e) => setK({ ...k, [name]: e.target.value }) });

  if (!stand) return <p className={meldung?.schlecht ? 'fehler' : 'leise-text'}>{meldung?.text ?? 'Wird geladen …'}</p>;

  return (
    <section className="abschnitt">
      <h3>Anmeldung mit SSO</h3>
      <p className="leise-text">
        Zusätzlich zur Anmeldung mit Passwort. Konten werden über die vom Anbieter bestätigte E-Mail-Adresse
        zugeordnet. Neue Konten entstehen nur bei offener Registrierung oder gesetzter Freigabeliste.
      </p>
      {stand.notaus && <p className="fehler">Per PLANR_SSO_AUS=1 abgeschaltet.</p>}
      <form className="formular" onSubmit={speichern}>
        <label className="schalter">
          <input type="checkbox" role="switch" checked={k.aktiv} onChange={(e) => setK({ ...k, aktiv: e.target.checked })} />
          „Mit SSO anmelden“ anbieten
        </label>
        <label className="feld">
          Aussteller (Issuer-URL)
          <input {...feld('aussteller')} placeholder="https://vm-debian-docker:8180/realms/homelab" />
        </label>
        <div className="feld-reihe">
          <label className="feld">
            Client-ID
            <input {...feld('clientId')} placeholder="planr" />
          </label>
          <label className="feld">
            Client-Geheimnis
            <input type="password" autoComplete="new-password" value={geheimnis} onChange={(e) => setGeheimnis(e.target.value)} />
            <span className="feld-hilfe">
              {stand.geheimnisDa ? 'Gespeichert. Leer lassen, um es zu behalten.' : 'Leer lassen bei einem öffentlichen Client.'}
            </span>
          </label>
          <label className="feld">
            Erlaubte Konten
            <input {...feld('erlaubt')} />
            <span className="feld-hilfe">E-Mail oder Nutzername. Leer erlaubt alle.</span>
          </label>
          <label className="feld">
            Adresse von Planr
            <input {...feld('adresse')} />
            <span className="feld-hilfe">Leer nimmt die aufgerufene Adresse.</span>
          </label>
        </div>
        <div className="knopfgruppe">
          <button type="submit" className="knopf primaer">
            Speichern
          </button>
          <button type="button" className="knopf" onClick={testen}>
            Verbindung testen
          </button>
        </div>
        {meldung && (
          <p role="status" className={meldung.schlecht ? 'fehler' : 'hinweis'}>
            {meldung.text}
          </p>
        )}
      </form>
      <h3>Beim Anbieter eintragen</h3>
      <dl className="angaben">
        <dt>Weiterleitung</dt>
        <dd>
          <code>{stand.rueckweg}</code>
        </dd>
        <dt>Nach dem Abmelden</dt>
        <dd>
          <code>{stand.abmeldeweg}</code>
        </dd>
      </dl>
    </section>
  );
}
