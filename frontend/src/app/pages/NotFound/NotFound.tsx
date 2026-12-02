import './NotFound.css';
import { Link } from 'react-router-dom';

export default function NotFound() {

  return (
    <div className="notfound-wrapper">
      <div className="notfound-header">
        <Link to="/" className="notfound-brand-link" aria-label="Briosolve Home">
          <img src="/briosolve-text-logo.svg" alt="Briosolve" className="notfound-brand-text-logo" />
        </Link>

      </div>

      <div className="notfound-content">
        <div className="notfound-image-container">
          <img
            src="/images/404.png"
            alt="404 Page Not Found"
            className="notfound-image"
          />
        </div>

        <h1 className="notfound-title">Uh-oh, page not found...</h1>

        <div className="notfound-actions">
          <Link to="/" className="notfound-home-btn">
            Go back home
          </Link>
        </div>
      </div>
    </div>
  );
}
