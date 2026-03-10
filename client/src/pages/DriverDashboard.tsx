import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocationHistory, useUpdateLocation } from "@/hooks/use-locations";
import { Navigation } from "@/components/Navigation";
import { TrackingMap } from "@/components/MapComponents";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Play, Square, Navigation2, Zap } from "lucide-react";
import { formatSpeed } from "@/lib/utils";

// Simulated path generator logic
function calculateNewPosition(lat: number, lng: number): { lat: number, lng: number, speed: number } {
  // Move roughly in a consistent direction but with slight randomness
  const latOffset = (Math.random() - 0.3) * 0.002; // Bias slightly North
  const lngOffset = (Math.random() - 0.3) * 0.002; // Bias slightly East
  
  // Calculate fake speed based on offset magnitude (distance)
  const dist = Math.sqrt(latOffset*latOffset + lngOffset*lngOffset);
  const speed = dist * 50000; // Fake multiplier to get reasonable km/h
  
  return {
    lat: lat + latOffset,
    lng: lng + lngOffset,
    speed: Math.max(10, Math.min(speed, 80)) // Clamp between 10 and 80 km/h
  };
}

export default function DriverDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const updateLocation = useUpdateLocation();
  
  // Start somewhere in NYC
  const [currentPos, setCurrentPos] = useState({ lat: 40.7128, lng: -74.0060, speed: 0 });
  const [isTracking, setIsTracking] = useState(false);
  
  const { data: history = [] } = useLocationHistory(user?.id);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  if (authLoading) return null;
  if (!user || user.role !== 'driver') return <Redirect href="/login" />;

  const toggleTracking = () => {
    if (isTracking) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setIsTracking(false);
      // Send one final stop update
      updateLocation.mutate({ ...currentPos, speed: 0 });
      setCurrentPos(prev => ({...prev, speed: 0}));
    } else {
      setIsTracking(true);
      // Immediate first update
      updateLocation.mutate({ lat: currentPos.lat, lng: currentPos.lng, speed: 20 });
      
      // Setup 5s interval
      intervalRef.current = setInterval(() => {
        setCurrentPos(prev => {
          const next = calculateNewPosition(prev.lat, prev.lng);
          updateLocation.mutate(next);
          return next;
        });
      }, 5000);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const activeDriverData = [{
    lat: currentPos.lat,
    lng: currentPos.lng,
    speed: currentPos.speed,
    timestamp: new Date().toISOString(),
    driverId: user.id,
    driverType: user.driverType,
    username: user.username
  }];

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      <Navigation />
      
      <main className="flex-1 relative">
        <TrackingMap 
          center={[currentPos.lat, currentPos.lng]}
          zoom={15}
          activeDrivers={activeDriverData}
          routeHistory={history}
          className="w-full h-[calc(100vh-73px)]"
          focusDriverId={user.id}
        />

        {/* Floating Control Panel */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 w-[90%] max-w-md">
          <div className="glass-dark p-6 rounded-3xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-display font-bold">Shift Console</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`w-2.5 h-2.5 rounded-full ${isTracking ? 'bg-success animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-slate-500'}`}></span>
                  <span className="text-sm font-medium text-slate-300">
                    {isTracking ? 'Transmitting GPS Data...' : 'Standby Mode'}
                  </span>
                </div>
              </div>
              
              <div className="text-right">
                <span className="text-xs text-slate-400 uppercase font-bold tracking-wider block mb-1">Current Speed</span>
                <div className="flex items-baseline justify-end gap-1">
                  <span className="text-3xl font-display font-black text-secondary">{Math.round(currentPos.speed)}</span>
                  <span className="text-sm text-secondary/70 font-bold">km/h</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
              <div>
                <span className="text-xs text-slate-400 block mb-1 flex items-center gap-1"><Navigation2 className="w-3 h-3"/> Latitude</span>
                <span className="font-mono text-sm">{currentPos.lat.toFixed(5)}</span>
              </div>
              <div>
                <span className="text-xs text-slate-400 block mb-1 flex items-center gap-1"><Navigation2 className="w-3 h-3"/> Longitude</span>
                <span className="font-mono text-sm">{currentPos.lng.toFixed(5)}</span>
              </div>
            </div>

            <Button 
              onClick={toggleTracking}
              className={`w-full h-14 rounded-2xl text-lg font-bold shadow-xl transition-all ${
                isTracking 
                  ? 'bg-destructive/10 text-destructive hover:bg-destructive/20 border border-destructive/30' 
                  : 'bg-gradient-to-r from-primary to-secondary hover:shadow-primary/25 hover:-translate-y-1 text-white border-0'
              }`}
            >
              {isTracking ? (
                <>
                  <Square className="w-5 h-5 mr-2 fill-current" /> End Shift & Stop Tracking
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 mr-2 fill-current" /> Start Shift & Transmit
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
