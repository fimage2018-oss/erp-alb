import { useEffect } from 'react';
import { MapContainer, TileLayer, useMap, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for Leaflet default icon issues in React
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Komponen untuk menghandle pergerakan kamera peta
const MapController = ({ focusPos }: { focusPos?: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    if (focusPos) {
      map.setView(focusPos, 10, { animate: true });
    }
  }, [focusPos, map]);
  return null;
};

// Ikon Truk Kustom
const truckIcon = L.divIcon({
  className: 'custom-truck-icon',
  html: `<div style="font-size: 24px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">🚛</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

interface Props {
  shipments: any[];
  focusId?: number;
}

const MapComponent = ({ shipments, focusId }: Props) => {
  const defaultCenter: [number, number] = [-2.5, 118];
  const defaultZoom = 5;

  const focusedShipment = shipments.find(s => s.id === focusId);
  const focusPos = focusedShipment?.pos as [number, number] | undefined;

  return (
    <div style={{ height: '100%', width: '100%', position: 'relative' }}>
      <MapContainer 
        center={defaultCenter} 
        zoom={defaultZoom} 
        style={{ height: '100%', width: '100%', background: '#f8f9fa' }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
        
        {/* Kontrol Kamera */}
        <MapController focusPos={focusPos} />

        {/* Render Semua Armada Aktif */}
        {shipments.map(s => (
          <Marker 
            key={s.id} 
            position={s.pos as [number, number]} 
            icon={truckIcon}
          >
            <Popup>
              <div style={{ padding: '4px' }}>
                <div style={{ fontWeight: 800, fontSize: '13px' }}>{s.inv}</div>
                <div style={{ fontSize: '11px', color: '#666' }}>{s.customer}</div>
                <div style={{ fontWeight: 600, marginTop: '4px' }}>Supir: {s.driver}</div>
                <div style={{ 
                  marginTop: '8px', padding: '4px 8px', borderRadius: '4px', background: 'var(--accent)', 
                  color: '#fff', fontSize: '10px', textAlign: 'center', fontWeight: 700 
                }}>
                  {s.status}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default MapComponent;
