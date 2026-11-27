import { Search, Heart, User as UserIcon, LogOut, Filter, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import BrandLogo from './BrandLogo';

interface NavbarProps {
  searchQuery?: string;
  onSearch: (query: string) => void;
  onHome: () => void;
  onWatchlistToggle?: () => void;
  onLoginClick?: () => void;
  onProfileClick?: () => void;
  onAdvancedSearchClick?: () => void;
  activeView?: string;
}

export default function Navbar({
  searchQuery = '',
  onSearch,
  onHome,
  onWatchlistToggle,
  onLoginClick,
  onProfileClick,
  onAdvancedSearchClick,
  activeView,
}: NavbarProps) {
  const { user, logout } = useAuth();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-3.5 sm:py-5 transition-all duration-300 bg-[#050505]/80 backdrop-blur-xl border-b border-white/5 lg:px-12">
      <button
        type="button"
        aria-label="Cinéphile Home"
        className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group shrink-0"
        onClick={onHome}
      >
        <BrandLogo className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-lg shadow-indigo-500/20 transition-transform group-hover:scale-105" />
        <span className="text-xl font-semibold tracking-tight text-white/90 font-display hidden sm:block">
          Ciné<span className="text-brand-accent">phile</span>
        </span>
      </button>

      <div className="flex flex-1 min-w-0 max-w-xl mx-1 sm:mx-6 items-center gap-1.5 sm:gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            type="text"
            value={searchQuery}
            placeholder="Search movies..."
            onChange={(e) => onSearch(e.target.value)}
            aria-label="Search movies"
            className="w-full pl-9 sm:pl-10 pr-8 sm:pr-9 py-2 sm:py-2.5 text-sm bg-white/5 border border-white/10 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500/30 backdrop-blur-md transition-all placeholder:text-white/30"
          />
          <Search className="pointer-events-none absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/40 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onAdvancedSearchClick}
          aria-label="Discover and Filter Movies"
          className={`p-2.5 rounded-full border transition-colors shrink-0 cursor-pointer ${
            activeView === 'search'
              ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
              : 'text-white/50 hover:text-white bg-white/5 border-white/10 hover:bg-white/10'
          }`}
          title="Advanced Search"
        >
          <Filter className="w-4 h-4" />
        </button>
      </div>
      
      <div className="flex items-center gap-1.5 sm:gap-4 lg:gap-8 shrink-0">
        {user ? (
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-6">
            <button 
              type="button"
              onClick={onWatchlistToggle}
              aria-label="Watchlist"
              className={`flex items-center gap-2 p-2 rounded-lg transition-all cursor-pointer ${
                activeView === 'watchlist'
                  ? 'text-indigo-400 bg-indigo-500/10'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              }`}
            >
              <Heart className={`w-5 h-5 sm:w-6 sm:h-6 ${activeView === 'watchlist' ? 'fill-indigo-400' : ''}`} />
              <span className="hidden lg:inline text-xs font-semibold uppercase tracking-wider">Watchlist</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-4 border-l border-white/10">
              <button 
                type="button"
                onClick={onProfileClick}
                aria-label="Profile"
                className="relative group transition-all active:scale-95 cursor-pointer"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-rose-500 rounded-full blur opacity-0 group-hover:opacity-40 transition duration-300" />
                {user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={user.displayName || 'User'} 
                    className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border object-cover ${
                      activeView === 'profile' ? 'border-indigo-400' : 'border-white/20'
                    }`}
                  />
                ) : (
                  <div className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center bg-white/10 text-white/60 ${
                    activeView === 'profile' ? 'border-indigo-400 text-indigo-300' : 'border-white/20'
                  }`}>
                    <UserIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                )}
              </button>
              <button 
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="p-2 text-white/40 hover:text-rose-400 transition-colors hidden sm:block cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        ) : (
          <button 
            type="button"
            onClick={onLoginClick}
            aria-label="Sign In"
            className="flex items-center gap-2 px-3 sm:px-6 py-2 sm:py-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-widest rounded-full transition-all border border-white/10 cursor-pointer"
          >
            <UserIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}
      </div>
    </nav>
  );
}

