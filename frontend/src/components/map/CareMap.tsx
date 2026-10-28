import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Provider } from '../../types';

interface CareMapProps {
  providers: Provider[];
  userLocation: { lat: number; lng: number } | null;
  selectedProviderId: string | null;
  onSelectProvider: (provider: Provider) => void;
  className?: string;
  center?: [number, number];
  zoom?: number;
}

export const CareMap: React.FC<CareMapProps> = ({
  providers,
  userLocation,
  selectedProviderId,
  onSelectProvider,
  className = 'h-[460px] w-full rounded-2xl overflow-hidden shadow-sm border border-slate-200',
  center,
  zoom
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [id: string]: L.Marker }>({});
  const userMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Agra Central Coordinates
    const defaultLat = 27.1850;
    const defaultLng = 78.0050;
    const initialLat = userLocation?.lat || defaultLat;
    const initialLng = userLocation?.lng || defaultLng;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    // CartoDB Voyager / OpenStreetMap standard layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update User Location Marker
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
          <div style="position: absolute; width: 32px; height: 32px; background: rgba(59, 130, 246, 0.35); border-radius: 50%; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="width: 18px; height: 18px; background: #2563eb; border: 3px solid white; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.3); z-index: 10;"></div>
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
          <b style="color: #1e3a8a;">Aapki Current Location (You)</b><br/>
          <span style="color: #64748b; font-size: 11px;">Patient Reference GPS</span>
        </div>
      `);

    userMarkerRef.current = marker;
  }, [userLocation]);

  // Center update effect when preset changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !center) return;
    map.flyTo(center, zoom || 12, { duration: 1.2 });
  }, [center, zoom]);

  // Update Provider Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove existing markers
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    const bounds = L.latLngBounds([]);
    if (userLocation) {
      bounds.extend([userLocation.lat, userLocation.lng]);
    }

    providers.forEach((p) => {
      if (!p.latitude || !p.longitude) return;

      bounds.extend([p.latitude, p.longitude]);

      const isHospital = p.type === 'HOSPITAL';
      const isSelected = p.id === selectedProviderId;

      // Clean SVG pin
      const iconHtml = isHospital
        ? `
          <div style="
            background: ${isSelected ? '#dc2626' : '#ef4444'};
            color: white;
            padding: 5px 8px;
            border-radius: 12px;
            font-size: 10px;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 4px;
            border: 2px solid white;
            box-shadow: 0 4px 10px rgba(220,38,38,${isSelected ? '0.6' : '0.35'});
            transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
            transition: transform 0.2s;
            cursor: pointer;
            white-space: nowrap;
          ">
            <span>🏥</span>
            <span>${p.clinicName.substring(0, 14)}</span>
          </div>
        `
        : `
          <div style="
            background: ${isSelected ? '#047857' : '#059669'};
            color: white;
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 10px;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 4px;
            border: 2px solid white;
            box-shadow: 0 4px 10px rgba(5,150,105,${isSelected ? '0.6' : '0.35'});
            transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
            transition: transform 0.2s;
            cursor: pointer;
            white-space: nowrap;
          ">
            <span>🩺</span>
            <span>${p.name.substring(0, 12)}</span>
          </div>
        `;

      const customIcon = L.divIcon({
        className: 'custom-provider-marker',
        html: iconHtml,
        iconAnchor: [30, 16],
        popupAnchor: [0, -18],
      });

      const mapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`;

      const popupContent = `
        <div style="font-family: system-ui, -apple-system, sans-serif; font-size: 12px; min-width: 200px; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 2px 6px; border-radius: 4px; background: ${isHospital ? '#fee2e2; color: #991b1b;' : '#d1fae5; color: #065f46;'}">
              ${isHospital ? 'HOSPITAL' : p.specialty}
            </span>
            <span style="font-weight: 700; color: #f59e0b; font-size: 11px;">★ ${p.rating}</span>
          </div>
          <h4 style="margin: 0 0 2px 0; font-size: 13px; font-weight: 700; color: #0f172a;">${p.name}</h4>
          <p style="margin: 0 0 4px 0; font-size: 11px; color: #64748b;">${p.title}</p>
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #334155; font-weight: 500;">
            📍 <b>${p.clinicName}</b><br/>${p.address}
          </p>
          ${p.distanceMiles ? `<p style="margin: 0 0 8px 0; font-size: 11px; color: #059669; font-weight: 700;">🚗 Approx Distance: ${p.distanceMiles} km</p>` : ''}
          <div style="display: flex; gap: 6px; margin-top: 6px;">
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
              🗺️ Google Maps Navigation
            </a>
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

    // Auto-fit bounds if markers exist
    if (bounds.isValid() && providers.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [providers, selectedProviderId]);

  // Pan to selected provider if changed
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedProviderId) return;

    const marker = markersRef.current[selectedProviderId];
    if (marker) {
      const latLng = marker.getLatLng();
      map.flyTo(latLng, 15, { duration: 0.8 });
      marker.openPopup();
    }
  }, [selectedProviderId]);

  return (
    <div className={className} style={{ position: 'relative' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%', zIndex: 1 }} />
      <style>{`
        .custom-provider-marker, .custom-user-marker {
          background: transparent !important;
          border: none !important;
        }
        @keyframes ping {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
};
