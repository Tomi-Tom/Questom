/** Ce qui traîne sur le bureau, vu d'en haut. Rien d'utile : le jeu se joue sans. */

/** La plante verte du guichet : des feuilles en éventail autour du pot. */
export const Plante = () => (
  <svg className="objet plante" viewBox="0 0 320 320" aria-hidden="true">
    <circle cx="168" cy="172" r="66" fill="#1d3b33" opacity=".2" />
    <circle cx="160" cy="160" r="62" fill="#c65b3c" />
    <circle cx="160" cy="160" r="50" fill="#4a2a20" />
    {Array.from({ length: 11 }, (_, i) => {
      const long = [1, 0.82, 0.94][i % 3]!;
      return (
        <g key={i} transform={`rotate(${i * 32.7} 160 160) translate(160 160) scale(${long})`}>
          <path d="M0 0C-34-40-32-104 0-150C32-104 34-40 0 0z" fill={i % 2 ? '#2f7a4d' : '#256340'} />
          <path d="M0-6C-4-50-3-96 0-140M0-46L-17-70M0-46L17-70M0-78L-15-100M0-78L15-100" fill="none" stroke="#8fd0a0" strokeWidth="3" strokeLinecap="round" opacity=".55" />
        </g>
      );
    })}
  </svg>
);

/** Le tampon et son encreur. */
export const Encreur = () => (
  <svg className="objet encreur" viewBox="0 0 260 170" aria-hidden="true">
    <rect x="14" y="26" width="150" height="116" rx="8" fill="#1d3b33" opacity=".22" />
    <rect x="6" y="16" width="150" height="116" rx="8" fill="#23262f" />
    <rect x="20" y="30" width="122" height="88" rx="4" fill="#4b2fa3" />
    <path d="M30 44c30-8 70 6 100-2M30 66c40 8 60-8 100 0M32 92c28-10 62 8 96-2" stroke="#6a4fd0" strokeWidth="5" fill="none" strokeLinecap="round" />
    <g transform="rotate(24 200 90)">
      <rect x="170" y="52" width="66" height="86" rx="7" fill="#1d3b33" opacity=".22" />
      <rect x="164" y="44" width="66" height="86" rx="7" fill="#7d4a2a" />
      <rect x="170" y="50" width="54" height="74" rx="4" fill="#a0653c" />
      <circle cx="197" cy="87" r="23" fill="#c65b3c" />
      <circle cx="191" cy="80" r="8" fill="#e58a68" />
    </g>
  </svg>
);

/** Le café du guichetier, qui refroidit. */
export const Tasse = () => (
  <svg className="objet tasse" viewBox="0 0 170 150" aria-hidden="true">
    <circle cx="78" cy="82" r="62" fill="#1d3b33" opacity=".2" />
    <circle cx="72" cy="74" r="62" fill="#f3f5f2" />
    <circle cx="72" cy="74" r="50" fill="#dfe5e0" />
    <rect x="112" y="64" width="46" height="20" rx="10" fill="#c22f5c" transform="rotate(-18 112 74)" />
    <circle cx="72" cy="74" r="40" fill="#c22f5c" />
    <circle cx="72" cy="74" r="33" fill="#4a2a20" />
    <path d="M52 66a22 22 0 0 1 24-13" stroke="#8a5a40" strokeWidth="5" fill="none" strokeLinecap="round" />
  </svg>
);

/** La sonnette du comptoir. */
export const Sonnette = () => (
  <svg className="objet sonnette" viewBox="0 0 130 130" aria-hidden="true">
    <circle cx="69" cy="72" r="54" fill="#1d3b33" opacity=".2" />
    <circle cx="63" cy="64" r="54" fill="#23262f" />
    <circle cx="63" cy="64" r="44" fill="#d9a72c" />
    <path d="M32 52a34 34 0 0 1 32-22" stroke="#f6dc8d" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="63" cy="64" r="11" fill="#8a6410" />
    <circle cx="61" cy="61" r="7" fill="#f6dc8d" />
  </svg>
);

/** Trois trombones échappés de leur boîte. */
export const Trombones = () => (
  <svg className="objet trombones" viewBox="0 0 160 110" aria-hidden="true">
    {(
      [
        [30, 50, -28, '#c22f5c'],
        [84, 40, 40, '#2b2350'],
        [118, 74, -8, '#1d6b47'],
      ] as const
    ).map(([x, y, a, c]) => (
      <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M-8-16v26a8 8 0 0 0 16 0v-32a6 6 0 0 0-12 0v28a3 3 0 0 0 6 0v-22" fill="none" stroke={c} strokeWidth="3.4" strokeLinecap="round" />
    ))}
  </svg>
);

export const Decor = () => (
  <div className="decor" aria-hidden="true">
    <Plante />
    <Tasse />
    <Sonnette />
    <Encreur />
    <Trombones />
  </div>
);
