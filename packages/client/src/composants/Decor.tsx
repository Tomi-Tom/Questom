/** Ce qui traîne sur le bureau, vu d'en haut. Rien d'utile : le jeu se joue sans. */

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

/** La corbeille où finissent les questions déjà jouées : la pile monte avec la partie. */
const Corbeille = ({ n }: { n: number }) => (
  <svg className="corbeille" viewBox="0 0 260 170" aria-hidden="true">
    <ellipse cx="132" cy="154" rx="122" ry="12" fill="#1d3b33" opacity=".25" />
    <path d="M22 40h216l-10 20H32z" fill="#3a3f4e" />
    <path d="M30 60h200v82H30z" fill="#262a36" />
    {Array.from({ length: Math.min(n, 9) }, (_, i) => (
      <g key={i} transform={`translate(${((i * 53) % 13) - 6} ${132 - i * 8})`}>
        <path d="M40 0h176v2.500H40z" fill="#fdfbf2" />
        <rect x="38" y="2" width="182" height="6" rx="1.500" fill={['#e9c883', '#e58ea3', '#dcb566', '#8fd2a8'][i % 4]} />
      </g>
    ))}
    <path d="M22 40v102a8 8 0 0 0 8 8h200a8 8 0 0 0 8-8V40" fill="none" stroke="#59607a" strokeWidth="7" strokeLinejoin="round" />
    <path d="M24 146h212M24 96h34M202 96h34" stroke="#59607a" strokeWidth="5" />
    <path d="M24 42l4 98" stroke="#a5adc4" strokeWidth="2" />
  </svg>
);

/** À gauche du sous-main : ce qui est classé, et de quoi tamponner. */
export const Comptoir = ({ classes }: { classes: number }) => (
  <div className="comptoir" aria-hidden="true">
    <div className="classees">
      <Corbeille n={classes} />
      <span>{classes === 0 ? 'Rien de classé' : classes === 1 ? '1 affaire classée' : `${classes} affaires classées`}</span>
    </div>
    <Encreur />
  </div>
);
