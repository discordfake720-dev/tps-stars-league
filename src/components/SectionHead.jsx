import { Link } from 'react-router-dom';

export default function SectionHead({ title, to, linkLabel }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {to && <Link to={to}>{linkLabel}</Link>}
    </div>
  );
}

export function PageTitle({ title, children }) {
  return (
    <header className="page-title">
      <div className="wrap">
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
    </header>
  );
}
