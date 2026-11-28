import GoogleMapView from './GoogleMapView.jsx';
import LeafletMapView from './LeafletMapView.jsx';

// Uses Google Maps when a key is configured, otherwise free OpenStreetMap
export default function MapView(props) {
  return import.meta.env.VITE_GOOGLE_MAPS_API_KEY ? <GoogleMapView {...props} /> : <LeafletMapView {...props} />;
}
