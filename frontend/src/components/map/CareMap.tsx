import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Provider } from '../../types';
import { Maximize2, Minimize2, Layers, MapPin, Building2, Stethoscope, Compass } from 'lucide-react';

interface CareMapProps {
  providers: Provider[];
  userLocation: { lat: number; lng: number } | null;
  selectedProviderId: string | null;
  onSelectProvider: (provider: Provider) => void;
  className?: string;
  center?: [number, number];
  zoom?: number;
  onBookAppointment?: (provider: Provider) => void;
}

export const CareMap: React.FC<CareMapProps> = ({
  providers,
  userLocation,
  selectedProviderId,
  onSelectProvider,
  center,
  zoom = 13,
  onBookAppointment
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<{ [id: string]: L.Marker }>({});
  const userMarkerRef = useRef<L.Marker | null>(null);

  const [isExpanded, setIsExpanded] = useState(false);
  const [mapType, setMapType] = useState<'street' | 'osm' | 'satellite'>('street');

  // Tile layer URL helper
  const getTileUrl = (type: 'street' | 'osm' | 'satellite') => {
    switch (type) {
      case 'satellite':
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      case 'osm':
        return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
      case 'street':
      default:
        return 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    }
  };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Default to Agra Center
    const defaultLat = 27.1850;
    const defaultLng = 78.0050;
    const initialLat = center ? center[0] : (userLocation?.lat || defaultLat);
    const initialLng = center ? center[1] : (userLocation?.lng || defaultLng);

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: zoom || 13,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    const tile = L.tileLayer(getTileUrl('street'), {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    tileLayerRef.current = tile;
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Handle Map Type change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const newTile = L.tileLayer(getTileUrl(mapType), {
      attribution: mapType === 'satellite' ? 'Tiles &copy; Esri' : '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);

    tileLayerRef.current = newTile;
  }, [mapType]);

  // Center update effect when preset or center changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (center) {
      map.flyTo(center, zoom || 13, { duration: 1.2 });
    }
  }, [center, zoom]);

  // Resize map when expanded or collapsed
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    setTimeout(() => {
      map.invalidateSize();
    }, 250);
  }, [isExpanded]);

  // Update User GPS Location Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userLocation) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    const userIcon = L.divIcon({
      className: 'custom-user-marker',
      html: `
        <div style="position: relative; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; width: 32px; height: 32px; background: rgba(37, 99, 235, 0.3); border-radius: 50%; animation: pulse 2s infinite;"></div>
          <div style="width: 18px; height: 18px; background: #2563eb; border: 3px solid white; border-radius: 50%; box-shadow: 0 2px 8px rgba(0,0,0,0.35); z-index: 10;"></div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16],
    });

    const marker = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
      .addTo(map)
      .bindPopup(`
        <div style="font-family: system-ui, sans-serif; font-size: 12px; padding: 4px;">
          <b style="color: #1e3a8a;">📍 Current Location (You)</b><br/>
          <span style="color: #64748b; font-size: 11px;">Reference Patient GPS Coordinates</span>
        </div>
      `);

    userMarkerRef.current = marker;
  }, [userLocation]);

  // Update Provider Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear previous markers
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    providers.forEach((p) => {
      if (!p.latitude || !p.longitude) return;

      const isHospital = p.type === 'HOSPITAL';
      const isSelected = p.id === selectedProviderId;

      // Color scheme: Red for Hospital, Emerald for Doctor
      const bgColor = isHospital
        ? (isSelected ? '#b91c1c' : '#dc2626')
        : (isSelected ? '#047857' : '#059669');

      const label = isHospital
        ? `🏥 ${p.clinicName.substring(0, 16)}`
        : `🩺 ${p.name.substring(0, 15)}`;

      const iconHtml = `
        <div style="
          background: ${bgColor};
          color: white;
          padding: 5px 9px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 4px;
          border: 2px solid white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.25);
          transform: ${isSelected ? 'scale(1.18)' : 'scale(1)'};
          transition: transform 0.2s ease;
          cursor: pointer;
          white-space: nowrap;
          z-index: ${isSelected ? 999 : 100};
        ">
          <span>${label}</span>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'custom-provider-marker',
        html: iconHtml,
        iconAnchor: [35, 16],
        popupAnchor: [0, -18],
      });

      const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;

      const popupContent = `
        <div style="font-family: system-ui, -apple-system, sans-serif; font-size: 12px; min-width: 240px; padding: 4px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
            <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 2px 8px; border-radius: 6px; background: ${isHospital ? '#fee2e2; color: #991b1b;' : '#d1fae5; color: #065f46;'}">
              ${isHospital ? '🏥 SUPER SPECIALITY HOSPITAL' : `🩺 ${p.specialty}`}
            </span>
            <span style="font-weight: 700; color: #f59e0b; font-size: 11px;">★ ${p.rating} (${p.reviewCount})</span>
          </div>
          <h4 style="margin: 0 0 2px 0; font-size: 14px; font-weight: 800; color: #0f172a;">${p.name}</h4>
          <p style="margin: 0 0 4px 0; font-size: 11px; color: #64748b; font-weight: 500;">${p.title}</p>
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #334155; line-height: 1.4;">
            📍 <b>${p.clinicName}</b><br/>
            ${p.address}, ${p.city} (${p.zipCode})
          </p>
          ${p.distanceMiles ? `<p style="margin: 0 0 6px 0; font-size: 11px; color: #059669; font-weight: 700;">🚗 Approx Distance: ${p.distanceMiles} km</p>` : ''}
          ${p.consultationFee ? `<p style="margin: 0 0 8px 0; font-size: 11px; color: #0284c7; font-weight: 700;">💳 Consultation Fee: ₹${p.consultationFee}</p>` : ''}

          <div style="display: flex; gap: 6px; margin-top: 8px;">
            <a href="${mapsDirectionsUrl}" target="_blank" rel="noopener noreferrer" style="
              flex: 1;
              background: #0f172a;
              color: white;
              text-align: center;
              padding: 6px 8px;
              border-radius: 8px;
              text-decoration: none;
              font-size: 11px;
              font-weight: 600;
              display: inline-block;
            ">
              🗺️ Google Maps
            </a>
            ${p.phone ? `
              <a href="tel:${p.phone}" style="
                background: #f1f5f9;
                color: #0f172a;
                text-align: center;
                padding: 6px 8px;
                border-radius: 8px;
                text-decoration: none;
                font-size: 11px;
                font-weight: 600;
                display: inline-block;
                border: 1px solid #cbd5e1;
              ">
                📞 Call OPD
              </a>
            ` : ''}
          </div>
        </div>
      `;

      const marker = L.marker([p.latitude, p.longitude], { icon: customIcon })
        .addTo(map)
        .bindPopup(popupContent);

      marker.on('click', () => {
        onSelectProvider(p);
      });

      markersRef.current[p.id] = marker;
    });
  }, [providers, selectedProviderId]);

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden shadow-sm border border-slate-200 transition-all duration-300 ${
      isExpanded ? 'h-[680px]' : 'h-[480px]'
    }`}>
      {/* Top Map Control Bar */}
      <div className="absolute top-3 left-3 right-3 z-[1000] flex items-center justify-between pointer-events-none">
        {/* Map Legend */}
        <div className="bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-md flex items-center space-x-3 pointer-events-auto">
          <div className="flex items-center space-x-1 text-xs font-bold text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block"></span>
            <span>Hospitals ({providers.filter(p => p.type === 'HOSPITAL').length})</span>
          </div>
          <div className="flex items-center space-x-1 text-xs font-bold text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
            <span>Specialist Doctors ({providers.filter(p => p.type !== 'HOSPITAL').length})</span>
          </div>
        </div>

        {/* Map View & Expand Controls */}
        <div className="flex items-center space-x-2 pointer-events-auto">
          {/* Layer Switcher */}
          <div className="bg-white/95 backdrop-blur-md p-1 rounded-xl border border-slate-200/80 shadow-md flex items-center space-x-1">
            <button
              type="button"
              onClick={() => setMapType('street')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                mapType === 'street' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Street
            </button>
            <button
              type="button"
              onClick={() => setMapType('satellite')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                mapType === 'satellite' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Satellite
            </button>
          </div>

          {/* Full Map Expand / Minimize Toggle */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="bg-white/95 backdrop-blur-md p-2 rounded-xl border border-slate-200/80 shadow-md text-slate-700 hover:bg-slate-100 transition flex items-center space-x-1 text-xs font-bold"
            title={isExpanded ? 'Collapse Map' : 'Full Map View'}
          >
            {isExpanded ? (
              <>
                <Minimize2 className="w-4 h-4 text-slate-700" />
                <span className="hidden sm:inline">Normal View</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 text-emerald-600" />
                <span className="hidden sm:inline">Agra Full Map</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Leaflet Container */}
      <div ref={mapContainerRef} className="w-full h-full" />
    </div>
  );
};
