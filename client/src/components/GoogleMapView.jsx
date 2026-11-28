import { useEffect, useRef } from 'react';
import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from '@react-google-maps/api';

const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const DEFAULT_CENTER = { lat: 34.0837, lng: 74.7973 }; // Srinagar

export default function MapView({ destinations, selected, onSelect }) {
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: KEY || '' });
  const mapRef = useRef(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !destinations.length) return;
    const sel = destinations.find((d) => d._id === selected);
    if (sel) { map.panTo({ lat: sel.lat, lng: sel.lng }); return; }
    const b = new window.google.maps.LatLngBounds();
    destinations.forEach((d) => b.extend({ lat: d.lat, lng: d.lng }));
    map.fitBounds(b, 60);
  }, [destinations, selected, isLoaded]);

  if (!KEY) return <div className="map placeholder">Set VITE_GOOGLE_MAPS_API_KEY in client/.env to enable the map.</div>;
  if (loadError) return <div className="map placeholder">Failed to load Google Maps.</div>;
  if (!isLoaded) return <div className="map placeholder">Loading map…</div>;

  const sel = destinations.find((d) => d._id === selected);
  return (
    <GoogleMap mapContainerClassName="map" center={DEFAULT_CENTER} zoom={6} onLoad={(m) => (mapRef.current = m)}>
      {destinations.map((d, i) => (
        <Marker key={d._id} position={{ lat: d.lat, lng: d.lng }} label={String(i + 1)} onClick={() => onSelect(d._id)} />
      ))}
      {sel && (
        <InfoWindow position={{ lat: sel.lat, lng: sel.lng }} onCloseClick={() => onSelect(null)}>
          <div><b>{sel.name}</b><br />{sel.address}</div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}
