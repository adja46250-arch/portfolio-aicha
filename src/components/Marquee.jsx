// Bande de texte défilante en continu (CSS pur, pas de JS lourd).
// items est répété deux fois pour boucler sans coupure visible.
// Un mot sur deux est en contour, ce qui suffit à les séparer.
export default function Marquee({ items }) {
  const doubled = [...items, ...items]

  return (
    <div className="marquee">
      <div className="marquee-track">
        {doubled.map((item, i) => (
          <span className={`marquee-item${i % 2 ? ' is-out' : ''}`} key={i}>
            {item}
          </span>
        ))}
      </div>
    </div>
  )
}
