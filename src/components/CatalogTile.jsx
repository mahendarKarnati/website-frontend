import { Link } from 'react-router';
import ProductImage from './ProductImage';

export default function CatalogTile({ product, heading: Heading = 'h2' }) {
  const title = product.designName || 'Handloom product';
  const details = [product.categoryName, product.fabricType].filter(Boolean).join(' · ');
  const price = product.displayPrice ?? product.basePrice;

  return (
    <article className="catalog-tile">
      <Link to={'/product/' + product.id} className="catalog-tile__link"
        aria-labelledby={'tile-title-' + product.id} aria-describedby={'tile-price-' + product.id}>
        <div className="catalog-tile__photo">
          <ProductImage src={product.thumbnail} alt="" />
        </div>
        <div className="catalog-tile__info">
          {details && <small className="catalog-tile__details" title={details}>{details}</small>}
          <Heading className="catalog-tile__title" id={'tile-title-' + product.id}>{title}</Heading>
          <div className="catalog-tile__footer">
            <strong id={'tile-price-' + product.id}>{price == null ? 'Price unavailable' : '₹' + Number(price).toLocaleString('en-IN')}</strong>
            <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </div>
        </div>
      </Link>
    </article>
  );
}
