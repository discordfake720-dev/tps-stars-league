import { useEffect, useState } from 'react';

const SHIELD = 'M4 4h40v23c0 10-9 16-20 19C13 43 4 37 4 27z';

// Black-and-white kit patterns, so clubs stay distinct without colour.
const PATTERNS = [
  <path key="stripes" d="M12 0h8v48h-8zM28 0h8v48h-8z" />,
  <path key="halves" d="M24 0h24v48H24z" />,
  <path key="sash" d="M36 0h14L12 48H-2z" />,
  <path key="hoops" d="M0 11h48v7H0zM0 30h48v7H0z" />,
  <path key="quarters" d="M0 0h24v24H0zM24 24h24v24H24z" />,
  <path key="chevron" d="M0 8l24 16L48 8v13L24 37 0 21z" />,
  <path key="solid" d="M0 0h48v48H0z" />,
  <path key="plain" d="" />,
];

const patternFor = (id = '') => ([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % PATTERNS.length);

/** Uploaded team logo, or a generated shield when there is none. */
export default function Crest({ team, size = 32 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [team?.logo_url]);

  if (team?.logo_url && !broken) {
    return <img className="crest" src={team.logo_url} alt="" width={size} height={size} onError={() => setBroken(true)} />;
  }
  const clip = `shield-${team?.id}`;
  return (
    <svg className="crest" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <clipPath id={clip}><path d={SHIELD} /></clipPath>
      <path d={SHIELD} fill="#fff" />
      <g clipPath={`url(#${clip})`} fill="#000">{PATTERNS[patternFor(team?.id)]}</g>
      <path d={SHIELD} fill="none" stroke="#000" strokeWidth="3" />
      {size >= 30 && (
        <>
          <path d="M9 17h30v13H9z" fill="#fff" stroke="#000" strokeWidth="1.500" />
          <text x="24" y="27.500" textAnchor="middle" fill="#000" fontSize="11" fontWeight="900" fontFamily="'Archivo Variable', sans-serif" style={{ fontStretch: '62%' }}>
            {team?.short_name?.slice(0, 4) ?? '?'}
          </text>
        </>
      )}
    </svg>
  );
}
