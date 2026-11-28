import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [34.0837, 74.7973]; // Srinagar

// numbered pin built with a divIcon (avoids bundler issues with Leaflet's default marker images)
const pin = (n) => L.divIcon({ className: '', html: `<div class="pin">${n}</div>`, iconSize: [28, 28], iconAnchor: [14, 28] });

export default function LeafletMapView({ destinations, selected, onSelect }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);

  useEffect(() => {
    map.current = L.map(el.current).setView(DEFAULT_CENTER, 6);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => map.current.remove();
  }, []);

  useEffect(() => {
    layer.current.clearLayers();
    destinations.forEach((d, i) => {
      L.marker([d.lat, d.lng], { icon: pin(i + 1) })
        .bindPopup(`<b>${d.name.replace(/</g, '&lt;')}</b>`)
        .on('click', () => onSelect(d._id))
        .addTo(layer.current);
    });
    const sel = destinations.find((d) => d._id === selected);
    if (sel) map.current.flyTo([sel.lat, sel.lng], Math.max(map.current.getZoom(), 12));
    else if (destinations.length) map.current.fitBounds(destinations.map((d) => [d.lat, d.lng]), { padding: [40, 40], maxZoom: 13 });
  }, [destinations, selected]);

  return <div ref={el} className="map" />;
}
