/**
 * Le guichet n° 7 : derrière la vitre, le bureau et ses classeurs ; devant, le comptoir où l'on
 * pose les papiers. Rien d'utile ici, tout est caché aux lecteurs d'écran.
 */
import { memo } from 'react';

const DOS = ['#4c3a8f', '#c8506f', '#2f7a57', '#e0b23f', '#31577f', '#8b3a5d', '#d8794a', '#5d8f86', '#2b2350'];

/** Un hasard toujours pareil : le bureau ne se range pas entre deux écrans. */
function* des(graine: number): Generator<number> {
  let x = graine;
  for (;;) {
    x = (x * 16807) % 2147483647;
    yield (x % 1000) / 1000;
  }
}

/** Une rangée de classeurs posés sur une planche, avec des trous, des piles, et un qui penche. */
function Rangee({ x, fin, y, graine }: { x: number; fin: number; y: number; graine: number }) {
  const h = des(graine);
  const t = () => h.next().value as number;
  const l = [];
  let n = 0;
  while (x < fin - 34) {
    const quoi = t();
    if (quoi < 0.13 && x < fin - 112) {
      // Une pile de chemises, d'où dépassent des feuilles.
      const couches = 5 + Math.floor(t() * 4);
      l.push(
        <g key={n++}>
          {Array.from({ length: couches }, (_, i) => {
            const d = t() * 12;
            return (
              <g key={i}>
                <rect x={x + 6 + d} y={y - 9 * (i + 1) - 1} width={84} height={3.5} fill="#fbf8ee" />
                <rect x={x + 4 + d * 0.6} y={y - 9 * i - 6.5} width={88} height={6.5} rx={1.5} fill={['#e9c883', '#dcb566', '#f0d79f', '#e58ea3'][Math.floor(t() * 4)]} />
              </g>
            );
          })}
        </g>,
      );
      x += 112;
      continue;
    }
    const w = 24 + Math.floor(t() * 4) * 4;
    const haut = 82 + Math.floor(t() * 3) * 7;
    const penche = quoi > 0.93 && x < fin - 70;
    const c = DOS[Math.floor(t() * DOS.length)]!;
    l.push(
      <g key={n++} transform={penche ? `rotate(-11 ${x} ${y}) translate(6 0)` : undefined}>
        <rect x={x} y={y - haut} width={w} height={haut} rx={2.5} fill={c} />
        <rect x={x} y={y - haut} width={5} height={haut} rx={2.5} fill="#fff" opacity=".22" />
        <rect x={x + w - 4} y={y - haut} width={4} height={haut} fill="#1b1430" opacity=".22" />
        <rect x={x + 5} y={y - haut + 12} width={w - 10} height={30} rx={1.5} fill="#fbf8ee" />
        <path d={`M${x + 8} ${y - haut + 20}h${w - 16}M${x + 8} ${y - haut + 27}h${(w - 16) * 0.7}M${x + 8} ${y - haut + 34}h${w - 16}`} stroke="#7a7396" strokeWidth="2" />
        <circle cx={x + w / 2} cy={y - 17} r={6.5} fill="#e9e4d6" />
        <circle cx={x + w / 2} cy={y - 17} r={4} fill="#1b1430" />
      </g>,
    );
    x += w + 1.5 + (penche ? 26 : quoi > 0.86 ? 14 : 0);
  }
  return <>{l}</>;
}

const Meuble = ({ x, w, graine }: { x: number; w: number; graine: number }) => (
  <g>
    <rect x={x} width={w} height="320" fill="#7b4a2c" />
    {[-14, 106, 226].map((y, i) => (
      <g key={y}>
        <rect x={x + 12} y={y} width={w - 24} height="108" fill="#4a2a1f" />
        <rect x={x + 12} y={y} width={w - 24} height="16" fill="#2c1814" opacity=".55" />
        <Rangee x={x + 18} fin={x + w - 16} y={y + 108} graine={graine + i * 77} />
      </g>
    ))}
    {[94, 214].map((y) => (
      <g key={y}>
        <rect x={x} y={y} width={w} height="12" fill="#a96a3d" />
        <rect x={x} y={y} width={w} height="3" fill="#cf9259" />
      </g>
    ))}
    <rect x={x} width="12" height="320" fill="#9a5f37" />
    <rect x={x + w - 12} width="12" height="320" fill="#8a5330" />
  </g>
);

const Bureau = memo(function Bureau() {
  return (
    <svg className="bureau" viewBox="0 0 1800 320" preserveAspectRatio="xMidYMax slice">
      <defs>
        <radialGradient id="q-lueur" cx=".5" cy=".28" r=".75">
          <stop offset="0" stopColor="#fff3b8" stopOpacity=".95" />
          <stop offset=".45" stopColor="#ffe08a" stopOpacity=".38" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="q-abat" x2="0" y2="1">
          <stop offset="0" stopColor="#4fae7c" />
          <stop offset="1" stopColor="#1c6b46" />
        </linearGradient>
      </defs>
      <rect width="1800" height="320" fill="#e4cf9f" />
      <Meuble x={-20} w={330} graine={41} />
      <Meuble x={548} w={420} graine={1207} />
      <Meuble x={968} w={330} graine={733} />
      <Meuble x={1548} w={290} graine={90} />
      {/* Le mur entre les meubles : la lampe à gauche, la pendule et l'avis à droite. */}
      <path d="M310 0h238v320H310zM1298 0h250v320h-250z" fill="#e9d6a8" />
      <path d="M310 236h238v84H310zM1298 236h250v84h-250z" fill="#8fb7a2" />
      <path d="M310 230h238v8H310zM1298 230h250v8h-250z" fill="#6d9882" />
      <circle cx="425" cy="190" r="190" fill="url(#q-lueur)" />
      <g>
        <path d="M425 190v96" stroke="#c9962f" strokeWidth="9" />
        <path d="M422 190v96" stroke="#f3d57e" strokeWidth="2.500" />
        <ellipse cx="425" cy="304" rx="58" ry="13" fill="#a87722" />
        <ellipse cx="425" cy="299" rx="58" ry="12" fill="#e0b44a" />
        <path d="M350 190c4-44 26-58 75-58s71 14 75 58z" fill="url(#q-abat)" />
        <path d="M366 180c6-26 22-36 46-38" stroke="#b5ecc9" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".7" />
        <path d="M348 190h154" stroke="#f7e6a6" strokeWidth="7" strokeLinecap="round" />
        <path d="M470 194v26" stroke="#c9962f" strokeWidth="2.500" />
        <circle cx="470" cy="223" r="4.500" fill="#c9962f" />
      </g>
      <g>
        <circle cx="1378" cy="104" r="50" fill="#2b2350" />
        <circle cx="1378" cy="104" r="42" fill="#fdf9ec" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M1378 68v7" stroke="#2b2350" strokeWidth={i % 3 ? 2.5 : 5} transform={`rotate(${i * 30} 1378 104)`} />
        ))}
        {/* Midi moins cinq, depuis toujours. */}
        <path d="M1378 104l-6-24M1378 104l-14-28" stroke="#2b2350" strokeWidth="5" strokeLinecap="round" />
        <circle cx="1378" cy="104" r="5" fill="#c8506f" />
      </g>
      <g transform="rotate(2.500 1486 120)">
        <rect x="1440" y="58" width="92" height="124" fill="#1b1430" opacity=".18" />
        <rect x="1436" y="52" width="92" height="124" fill="#fdfbf2" />
        <path d="M1448 74h68M1448 90h68M1448 106h50M1448 122h68M1448 138h34" stroke="#8a84a6" strokeWidth="5" />
        <circle cx="1504" cy="152" r="13" fill="none" stroke="#5a2fc0" strokeWidth="4" />
        <circle cx="1482" cy="58" r="6" fill="#c8506f" />
      </g>
      {/* Le pied du bureau d'en face. */}
      <path d="M0 312h1800v8H0z" fill="#5b3524" />
    </svg>
  );
});

/** Le disque percé par lequel on se parle. */
const Hygiaphone = () => (
  <svg className="hygiaphone" viewBox="0 0 120 120">
    <circle cx="62" cy="64" r="56" fill="#1b1430" opacity=".25" />
    <circle cx="60" cy="60" r="56" fill="#8f98a3" />
    <circle cx="60" cy="60" r="56" fill="none" stroke="#dfe5ea" strokeWidth="3" />
    <circle cx="60" cy="60" r="46" fill="#c9d0d6" />
    <path d="M22 44a42 42 0 0 1 34-26" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".8" />
    {[
      [0, 1],
      [15, 6],
      [29, 12],
    ].map(([r, n]) => Array.from({ length: n! }, (_, i) => <circle key={`${r}-${i}`} cx={60 + r! * Math.cos((i * 2 * Math.PI) / n! + r!)} cy={60 + r! * Math.sin((i * 2 * Math.PI) / n! + r!)} r="4.600" fill="#2b2533" />))}
    {[45, 135, 225, 315].map((a) => (
      <circle key={a} cx={60 + 51 * Math.cos((a * Math.PI) / 180)} cy={60 + 51 * Math.sin((a * Math.PI) / 180)} r="3" fill="#5c6570" />
    ))}
  </svg>
);

/** `ferme` : le store descend pendant qu'on se passe l'appareil. */
export function Lieu({ ferme = false }: { ferme?: boolean }) {
  return (
    <div className="lieu" aria-hidden="true">
      <div className="vitrine">
        <Bureau />
        <div className="store" data-ferme={ferme || undefined}>
          <span>On ne regarde pas</span>
        </div>
        <div className="reflets" />
        <Hygiaphone />
        <div className="poutre">
          <span className="enseigne">Guichet 7</span>
        </div>
      </div>
      <div className="rebord" />
    </div>
  );
}
