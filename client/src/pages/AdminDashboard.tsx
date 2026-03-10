import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useUsers, useCreateUser } from "@/hooks/use-users";
import { useAllLocations } from "@/hooks/use-locations";
import { Navigation } from "@/components/Navigation";
import { TrackingMap } from "@/components/MapComponents";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Users, Activity, Truck, Bike } from "lucide-react";
import { formatSpeed, formatDate } from "@/lib/utils";

export default function AdminDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: users = [], isLoading: usersLoading } = useUsers();
  const { data: locations = [] } = useAllLocations();
  const createUser = useCreateUser();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [focusDriverId, setFocusDriverId] = useState<number | undefined>();

  // Form State
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    role: "driver",
    driverType: "truck"
  });

  if (authLoading) return null;
  if (!user || user.role !== 'admin') return <Redirect href="/login" />;

  const drivers = users.filter(u => u.role === 'driver');
  const activeLocations = locations.filter(loc => drivers.some(d => d.id === loc.driverId));

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUser.mutateAsync(formData);
      setIsDialogOpen(false);
      setFormData({ username: "", password: "", role: "driver", driverType: "truck" });
    } catch (error) {
      // Handled by hook
    }
  };

  const getDriverLocation = (driverId: number) => {
    return activeLocations.find(l => l.driverId === driverId);
  };

  const mapData = activeLocations.map(loc => {
    const driver = users.find(u => u.id === loc.driverId);
    return {
      ...loc,
      driverType: driver?.driverType,
      username: driver?.username
    };
  });

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      <Navigation />
      
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-full md:w-[400px] border-r border-border bg-white flex flex-col shadow-xl z-20">
          <div className="p-6 border-b border-border bg-gradient-to-br from-white to-slate-50">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-display font-bold text-foreground">Fleet Control</h2>
                <p className="text-sm text-muted-foreground">Manage and track all drivers</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Activity className="w-6 h-6 text-primary" />
              </div>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="w-full rounded-xl bg-gradient-to-r from-primary to-primary/80 shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all">
                  <Plus className="w-4 h-4 mr-2" />
                  Register New Driver
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md rounded-2xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-display">Register Driver</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateUser} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input 
                      required 
                      value={formData.username}
                      onChange={e => setFormData({...formData, username: e.target.value})}
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input 
                      type="password" 
                      required 
                      value={formData.password}
                      onChange={e => setFormData({...formData, password: e.target.value})}
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Vehicle Type</Label>
                    <Select 
                      value={formData.driverType} 
                      onValueChange={val => setFormData({...formData, driverType: val})}
                    >
                      <SelectTrigger className="rounded-lg">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="truck">Delivery Truck</SelectItem>
                        <SelectItem value="motor">Motorcycle</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full rounded-xl mt-6"
                    disabled={createUser.isPending}
                  >
                    {createUser.isPending ? "Creating..." : "Create Account"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4 px-2">
              Active Drivers ({drivers.length})
            </h3>
            
            {drivers.map(driver => {
              const loc = getDriverLocation(driver.id);
              const isOnline = !!loc;
              
              return (
                <div 
                  key={driver.id}
                  onClick={() => loc && setFocusDriverId(driver.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    focusDriverId === driver.id 
                      ? 'bg-primary/5 border-primary shadow-md' 
                      : 'bg-white border-border hover:border-primary/30 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${driver.driverType === 'truck' ? 'bg-secondary/10 text-secondary' : 'bg-accent/10 text-accent'}`}>
                        {driver.driverType === 'truck' ? <Truck className="w-5 h-5" /> : <Bike className="w-5 h-5" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-foreground">{driver.username}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-success animate-pulse' : 'bg-muted-foreground'}`}></span>
                          <span className="text-xs text-muted-foreground">
                            {isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {isOnline && loc && (
                    <div className="mt-4 pt-3 border-t border-border/50 grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground text-xs block mb-0.5">Speed</span>
                        <span className="font-semibold">{formatSpeed(loc.speed)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground text-xs block mb-0.5">Last Update</span>
                        <span className="font-medium">{formatDate(loc.timestamp)}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            
            {drivers.length === 0 && !usersLoading && (
              <div className="text-center py-10 px-4 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No drivers registered yet. Create one to start tracking.</p>
              </div>
            )}
          </div>
        </aside>

        {/* Map Area */}
        <div className="flex-1 relative bg-slate-100">
          <TrackingMap 
            activeDrivers={mapData} 
            focusDriverId={focusDriverId}
            className="w-full h-full"
            zoom={13}
          />
        </div>
      </main>
    </div>
  );
}
