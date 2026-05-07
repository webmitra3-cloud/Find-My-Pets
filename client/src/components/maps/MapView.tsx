import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import marker2x from 'leaflet/dist/images/marker-icon-2x.png';
import marker from 'leaflet/dist/images/marker-icon.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as { _getIconUrl?: () => string })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: marker2x,
  iconUrl: marker,
  shadowUrl: shadow
});

interface MapViewProps {
  lat: number;
  lng: number;
}

const MapView = ({ lat, lng }: MapViewProps) => {
  return (
    <MapContainer center={{ lat, lng }} zoom={13} className="h-64 w-full rounded-2xl">
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={{ lat, lng }} />
    </MapContainer>
  );
};

export default MapView;
