import React, { useEffect, useRef, useState } from 'react';

let mapsApiPromise;

function loadGoogleMaps(apiKey) {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (mapsApiPromise) return mapsApiPromise;

  mapsApiPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        mapsApiPromise = null;
        reject(new Error('Google Maps loaded without its map library.'));
      }
    };
    script.onerror = () => {
      mapsApiPromise = null;
      reject(new Error('Google Maps could not be loaded. Check the browser API key and Maps JavaScript API settings.'));
    };
    document.head.appendChild(script);
  });

  return mapsApiPromise;
}

function GoogleMapPicker({ location, onChange }) {
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const marker = useRef(null);
  const onChangeRef = useRef(onChange);
  const [status, setStatus] = useState('Loading Google Maps...');
  const [loadError, setLoadError] = useState('');
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!apiKey) {
      setLoadError('Set VITE_GOOGLE_MAPS_API_KEY in the frontend environment to enable map selection.');
      return undefined;
    }

    let active = true;
    loadGoogleMaps(apiKey)
      .then((maps) => {
        if (!active || !mapElement.current) return;

        const hasLocation = Number.isFinite(location?.latitude)
          && Number.isFinite(location?.longitude);
        const map = new maps.Map(mapElement.current, {
          center: hasLocation
            ? { lat: location.latitude, lng: location.longitude }
            : { lat: 20.5937, lng: 78.9629 },
          zoom: hasLocation ? 15 : 5,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        mapInstance.current = map;

        if (hasLocation) {
          marker.current = new maps.Marker({
            map,
            position: { lat: location.latitude, lng: location.longitude },
          });
        }

        map.addListener('click', (event) => {
          const latitude = event.latLng?.lat();
          const longitude = event.latLng?.lng();
          if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

          if (marker.current) {
            marker.current.setPosition({ lat: latitude, lng: longitude });
          } else {
            marker.current = new maps.Marker({
              map,
              position: { lat: latitude, lng: longitude },
            });
          }
          onChangeRef.current({ latitude, longitude });
          setStatus('Delivery pin selected.');
        });
        setStatus('Click the map to pin your delivery location.');
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message);
          setStatus('');
        }
      });

    return () => {
      active = false;
      if (mapInstance.current && window.google?.maps) {
        window.google.maps.event.clearInstanceListeners(mapInstance.current);
      }
      if (marker.current) marker.current.setMap(null);
      mapInstance.current = null;
      marker.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    const hasLocation = Number.isFinite(location?.latitude)
      && Number.isFinite(location?.longitude);
    if (!hasLocation || !marker.current || !mapInstance.current) return;

    const position = { lat: location.latitude, lng: location.longitude };
    marker.current.setPosition(position);
    mapInstance.current.setCenter(position);
  }, [location?.latitude, location?.longitude]);

  return (
    <div className="google-map-picker">
      {loadError ? (
        <div className="google-map-picker__message" role="alert">{loadError}</div>
      ) : (
        <>
          <div className="google-map-picker__map" ref={mapElement} aria-label="Select delivery location on Google Maps" />
          {status && <p className="google-map-picker__status" role="status">{status}</p>}
        </>
      )}
      {location && (
        <p className="google-map-picker__coordinates">
          Selected coordinates: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
        </p>
      )}
    </div>
  );
}

export default GoogleMapPicker;
