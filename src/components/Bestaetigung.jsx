import { bestaetigungBeantworten, useStore } from '../store.js';

export default function Bestaetigung() {
  const b = useStore((s) => s.bestaetigung);
  if (!b) return null;
  return (
    <div className="dialog-grund" onPointerDown={() => bestaetigungBeantworten(false)}>
      <div className="dialog schmal" onPointerDown={(e) => e.stopPropagation()} role="alertdialog">
        <p>{b.text}</p>
        <div className="knopfgruppe rechts">
          <button type="button" className="knopf" onClick={() => bestaetigungBeantworten(false)}>
            Abbrechen
          </button>
          <button type="button" className="knopf gefahr voll" autoFocus onClick={() => bestaetigungBeantworten(true)}>
            {b.ja}
          </button>
        </div>
      </div>
    </div>
  );
}
