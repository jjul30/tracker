import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Map, LogOut, User as UserIcon, LayoutDashboard, Route as RouteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Navigation() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full glass-panel border-b border-white/20 px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-gradient-to-br from-primary to-secondary p-2 rounded-xl group-hover:scale-105 transition-transform duration-300 shadow-lg shadow-primary/20">
            <Map className="w-6 h-6 text-white" />
          </div>
          <span className="font-display font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
            TrackGrid
          </span>
        </Link>

        <nav className="flex items-center gap-4">
          {user ? (
            <>
              {user.role === 'admin' && (
                <Link href="/admin" className={`text-sm font-semibold transition-colors hover:text-primary ${location === '/admin' ? 'text-primary' : 'text-muted-foreground'}`}>
                  Admin Dashboard
                </Link>
              )}
              {user.role === 'driver' && (
                <Link href="/driver" className={`text-sm font-semibold transition-colors hover:text-primary ${location === '/driver' ? 'text-primary' : 'text-muted-foreground'}`}>
                  Driver Panel
                </Link>
              )}
              
              <div className="h-6 w-px bg-border mx-2 hidden sm:block"></div>
              
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 bg-secondary/10 px-3 py-1.5 rounded-full border border-secondary/20">
                  <UserIcon className="w-4 h-4 text-secondary" />
                  <span className="text-sm font-medium text-secondary-foreground">{user.username}</span>
                  <span className="text-xs uppercase tracking-wider font-bold text-secondary bg-secondary/20 px-2 py-0.5 rounded-md ml-1">
                    {user.role}
                  </span>
                </div>
                
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => logout()}
                  className="hover:bg-destructive/10 hover:text-destructive transition-colors"
                  title="Log out"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/login">
                <Button className="rounded-xl font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:-translate-y-0.5 transition-all bg-gradient-to-r from-primary to-primary/80">
                  Sign In
                </Button>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
