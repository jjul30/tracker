import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import { MapPin, Navigation, Truck, Bike } from "lucide-react";
import { formatSpeed, formatDate } from "@/lib/utils";

// Create custom DOM markers since default Leaflet images break in Vite
const createIcon = (colorClass: string, isPulsing: boolean = false) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div class="relative flex items-center justify-center w-8 h-8">
        ${isPulsing ? `<div class="absolute w-full h-full rounded-full animate-ping opacity-50 ${colorClass}"></div>` : ''}
        <div class="relative z-10 w-4 h-4 rounded-full border-2 border-white shadow-md ${colorClass}"></div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

const icons = {
  driver: createIcon('bg-primary', true),
  truck: createIcon('bg-secondary', true),
  motor: createIcon('bg-accent', true),
  history: createIcon('bg-muted-foreground/50'),
};

interface LocationPoint {
  lat: number;
  lng: number;
  speed: number;
  timestamp: string | null;
  driverId?: number;
  driverType?: string | null;
  username?: string;
}

interface TrackingMapProps {
  center?: [number, number];
  zoom?: number;
  activeDrivers?: LocationPoint[];
  routeHistory?: LocationPoint[];
  className?: string;
  focusDriverId?: number;
}

// Helper component to recenter map when focus changes
function MapRecenter({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
}

export function TrackingMap({ 
  center = [40.7128, -74.0060], // Default NYC
  zoom = 13,
  activeDrivers = [],
  routeHistory = [],
  className = "w-full h-full rounded-2xl overflow-hidden shadow-lg",
  focusDriverId
}: TrackingMapProps) {
  
  const [mapCenter, setMapCenter] = useState<[number, number]>(center);
  
  useEffect(() => {
    if (focusDriverId && activeDrivers.length > 0) {
      const driver = activeDrivers.find(d => d.driverId === focusDriverId);
      if (driver) {
        setMapCenter([driver.lat, driver.lng]);
      }
    } else if (activeDrivers.length > 0 && !focusDriverId && activeDrivers[0]) {
      // Optional: Auto-center on first driver if no focus provided
      // setMapCenter([activeDrivers[0].lat, activeDrivers[0].lng]);
    }
  }, [focusDriverId, activeDrivers]);

  const historyCoordinates = routeHistory.map(pt => [pt.lat, pt.lng] as [number, number]);

  return (
    <div className={className}>
      <MapContainer 
        center={mapCenter} 
        zoom={zoom} 
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        
        <MapRecenter center={mapCenter} zoom={zoom} />

        {/* Draw Route History */}
        {historyCoordinates.length > 1 && (
          <Polyline 
            positions={historyCoordinates} 
            color="hsl(250, 85%, 60%)" 
            weight={4}
            opacity={0.6}
            dashArray="10, 10"
          />
        )}

        {/* Draw Active Drivers */}
        {activeDrivers.map((driver, idx) => {
          let icon = icons.driver;
          if (driver.driverType === 'truck') icon = icons.truck;
          if (driver.driverType === 'motor') icon = icons.motor;

          return (
            <Marker 
              key={`driver-${driver.driverId || idx}`} 
              position={[driver.lat, driver.lng]} 
              icon={icon}
            >
              <Popup className="rounded-xl overflow-hidden shadow-xl border-0">
                <div className="p-3 bg-white min-w-[200px]">
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b border-border">
                    {driver.driverType === 'truck' ? <Truck className="w-4 h-4 text-secondary" /> : 
                     driver.driverType === 'motor' ? <Bike className="w-4 h-4 text-accent" /> :
                     <Navigation className="w-4 h-4 text-primary" />}
                    <h4 className="font-bold font-display text-foreground">
                      {driver.username || `Driver #${driver.driverId}`}
                    </h4>
                    <span className="ml-auto text-xs uppercase bg-muted px-2 py-0.5 rounded-md font-bold text-muted-foreground">
                      {driver.driverType || 'Unknown'}
                    </span>
                  </div>
                  
                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Speed:</span>
                      <span className="font-semibold text-foreground">{formatSpeed(driver.speed)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Updated:</span>
                      <span className="font-medium">{formatDate(driver.timestamp)}</span>
                    </div>
                    <div className="pt-2 text-xs opacity-60">
                      {driver.lat.toFixed(4)}, {driver.lng.toFixed(4)}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
