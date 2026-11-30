import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { collectionBanners, handloomFilms, homeMediaUrl } from '../homeMedia';

const BANNER_INTERVAL = 7600;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function useCarousel(total) {
  const [index, select] = useState(0);
  const move = useCallback((direction) => {
    select((current) => (current + direction + total) % total);
  }, [total]);
  return { index, select, move };
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() => window.matchMedia?.(REDUCED_MOTION).matches ?? false);
  useEffect(() => {
    const preference = window.matchMedia?.(REDUCED_MOTION);
    const update = (event) => setReduced(event.matches);
    preference?.addEventListener?.('change', update);
    return () => preference?.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

function CarouselButton({ label, icon, onClick }) {
  return (
    <button className="media-carousel-button" type="button" aria-label={label} title={label} onClick={onClick}>
      <i className={'bi bi-' + icon} aria-hidden="true" />
    </button>
  );
}

function CarouselArrows({ subject, onMove }) {
  return (
    <div className="media-carousel-arrows">
      <CarouselButton label={'Previous ' + subject} icon="chevron-left" onClick={() => onMove(-1)} />
      <CarouselButton label={'Next ' + subject} icon="chevron-right" onClick={() => onMove(1)} />
    </div>
  );
}

export function CollectionCarousel() {
  const total = collectionBanners.length;
  const { index, select, move } = useCarousel(total);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const reducedMotion = useReducedMotion();
  const region = useRef(null);
  const [inView, setInView] = useState(true);
  const banner = collectionBanners[index];
  const rotating = !reducedMotion && !paused && !hovered && inView;

  useEffect(() => {
    if (!window.IntersectionObserver) return undefined;
    const observer = new window.IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(region.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!rotating) return undefined;
    const timer = window.setTimeout(() => move(1), BANNER_INTERVAL);
    return () => window.clearTimeout(timer);
  }, [index, move, rotating]);

  function chooseBanner(nextIndex) {
    setPaused(true);
    select(nextIndex);
  }

  function moveBanner(direction) {
    setPaused(true);
    move(direction);
  }

  function preloadNextBanner() {
    if (paused || reducedMotion || !inView) return;
    const image = new Image();
    image.fetchPriority = 'low';
    image.src = homeMediaUrl(collectionBanners[(index + 1) % total].image);
  }

  return (
    <section className="collection-carousel" aria-label="Featured collections" aria-roledescription="carousel"
      ref={region} onPointerEnter={(event) => setHovered(event.pointerType !== 'touch')} onPointerLeave={() => setHovered(false)}>
      <div className="collection-carousel__controls" role="group" aria-label="Banner controls">
        {!reducedMotion && <CarouselButton label={paused ? 'Start banner rotation' : 'Pause banner rotation'}
          icon={paused ? 'play-fill' : 'pause-fill'} onClick={() => setPaused((current) => !current)} />}
        <div className="collection-carousel__indicators" role="group" aria-label="Choose a banner">
          {collectionBanners.map((item, position) => (
            <button key={item.image} type="button" aria-label={'Show banner ' + (position + 1) + ' of ' + total + ' — ' + item.title}
              aria-current={position === index ? 'true' : undefined} onClick={() => chooseBanner(position)} />
          ))}
        </div>
        <CarouselArrows subject="banner" onMove={moveBanner} />
      </div>
      <div className="collection-carousel__stage" role="group" aria-roledescription="slide"
        aria-label={(index + 1) + ' of ' + total} aria-live={rotating ? 'off' : 'polite'} onFocusCapture={() => setPaused(true)}>
        <div className="collection-carousel__copy">
          <span className="eyebrow">Sneha Handlooms</span>
          <h1>{banner.title}</h1>
          <p>{banner.description}</p>
          <Link to="/products" className="dashboard-primary-action">
            Explore collections <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </Link>
        </div>
        <div className="collection-carousel__art">
          <img key={banner.image} src={homeMediaUrl(banner.image)} alt={banner.alt} width="1600" height="900"
            fetchPriority={index === 0 ? 'high' : 'auto'} decoding="async" onLoad={preloadNextBanner} />
        </div>
      </div>
    </section>
  );
}

export function FilmCarousel() {
  const { index, select, move } = useCarousel(handloomFilms.length);
  const active = handloomFilms[index];
  const titleId = useId();
  const playerId = useId();
  const captionId = useId();

  return (
    <section className="film-carousel" aria-labelledby={titleId} aria-roledescription="carousel">
      <header className="film-carousel__header">
        <h2 id={titleId}>Handloom in motion</h2>
        <CarouselArrows subject="video" onMove={move} />
      </header>
      <div className="film-carousel__layout">
        <figure className="film-carousel__player">
          <video key={active.file} id={playerId} src={homeMediaUrl(active.file + '.mp4')} poster={homeMediaUrl(active.poster)}
            controls preload="none" playsInline muted aria-label={active.title} aria-describedby={captionId}>
            Your browser cannot play this video. <a href={homeMediaUrl(active.file + '.mp4')}>Download {active.title}</a>.
          </video>
          <figcaption id={captionId} aria-live="polite">{active.description}</figcaption>
        </figure>
        <div className="film-carousel__list" role="group" aria-label="Choose a video">
          {handloomFilms.map((film, position) => (
            <button key={film.file} type="button" className="film-carousel__option" aria-pressed={position === index}
              aria-controls={playerId} onClick={() => select(position)}>
              <span className="film-carousel__thumbnail">
                <img src={homeMediaUrl(film.file + '-thumb.webp')} width="288" height="162" loading="lazy" alt="" />
                <i className="bi bi-play-fill" aria-hidden="true" />
              </span>
              <span>{film.title}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
