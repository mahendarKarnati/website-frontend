import { Link } from 'react-router';
import { CollectionCarousel, FilmCarousel } from './components/HomeCarousels';
import './theme/home.css';

export default function Home() {
  return (
    <div className="store-home">
      <CollectionCarousel />
      <section className="home-paths" aria-label="Shop by interest">
        <Link to="/products"><i className="bi bi-grid" aria-hidden="true" /><h2>Browse fabrics</h2><i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
        <Link to="/account/password"><i className="bi bi-person" aria-hidden="true" /><h2>Your account</h2><i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
        <Link to="/orders"><i className="bi bi-box-seam" aria-hidden="true" /><h2>Track an order</h2><i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
      </section>
      <FilmCarousel />
    </div>
  );
}
