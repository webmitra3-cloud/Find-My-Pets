import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L, { LeafletMouseEvent } from 'leaflet';
import marker2x from 'leaflet/dist/images/marker-icon-2x.png';
import marker from 'leaflet/dist/images/marker-icon.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';
import Button from '../ui/Button';

delete (L.Icon.Default.prototype as { _getIconUrl?: () => string })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: marker2x,
  iconUrl: marker,
  shadowUrl: shadow
});

interface MapPickerProps {
  value?: { lat: number; lng: number };
  onChange: (value: { lat: number; lng: number }) => void;
}

const ClickHandler = ({ onChange }: { onChange: (value: { lat: number; lng: number }) => void }) => {
  useMapEvents({
    click(e: LeafletMouseEvent) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng });
    }
  });
  return null;
};

const MapPicker = ({ value, onChange }: MapPickerProps) => {
  const defaultLat = Number(import.meta.env.VITE_DEFAULT_LAT ?? 40.7128);
  const defaultLng = Number(import.meta.env.VITE_DEFAULT_LNG ?? -74.006);
  const center = value ?? { lat: defaultLat, lng: defaultLng };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="space-y-3">
      <MapContainer center={center} zoom={13} className="h-64 w-full rounded-2xl">
        <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ClickHandler onChange={onChange} />
        {value && <Marker position={value} />}
      </MapContainer>
      <Button type="button" variant="outline" onClick={useCurrentLocation}>
        Use My Current Location
      </Button>
    </div>
  );
};

export default MapPicker;
