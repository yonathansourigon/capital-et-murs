/* src/components/Notes.jsx — Affichage d'une notation sur 5 */
const f = (n) => String(n).replace(".", ",");
export default function Notes({ notation, raisons = true }) {
  if (!notation?.notes.length) return null;
  return (
    <div className="notes">
      {notation.notes.map((n) => (
        <div key={n.cle}>
          <div className="notes-l"><span>{n.label}</span><span className="num">{f(n.note)} / 5</span></div>
          <div className="jauge" aria-hidden="true"><i style={{ width: `${n.note * 20}%` }} /></div>
          {raisons && <p className="small soft">{n.raison}</p>}
        </div>
      ))}
    </div>
  );
}
