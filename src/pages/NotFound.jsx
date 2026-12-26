import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="state section">
      <h1>Page not found</h1>
      <p>That page does not exist, or it has been removed.</p>
      <Link to="/" className="button">Go to the homepage</Link>
    </div>
  );
}
