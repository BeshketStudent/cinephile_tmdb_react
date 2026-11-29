import type { ReactNode } from 'react';
import { Search, Bookmark, User as UserIcon, LogOut, Filter, X } from 'lucide-react';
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
  bottomBar?: ReactNode;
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
  bottomBar,
}: NavbarProps) {
  const { user, logout } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#050505]/90 backdrop-blur-xl border-b border-white/10 transition-all duration-300">
      <nav className="flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-3.5 sm:py-5 lg:px-12">
      <button
        type="button"
        aria-label="Cinéphile Home"
        className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group shrink-0"
        onClick={onHome}
      >
        <BrandLogo className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl shadow-lg shadow-indigo-500/20 transition-transform group-hover:scale-105" />
        <span className="text-xl font-semibold tracking-tight text-white font-display hidden sm:block">
          Ciné<span className="text-brand-accent">phile</span>
        </span>
      </button>

      <div className="flex flex-1 min-w-0 max-w-xl mx-1 sm:mx-6 items-center gap-1.5 sm:gap-2">
        <div className="relative flex-1 min-w-0">
          <input
            type="text"
            value={searchQuery}
            placeholder="Search movies & series..."
            onChange={(e) => onSearch(e.target.value)}
            aria-label="Search movies and series"
            className="w-full pl-9 sm:pl-10 pr-8 sm:pr-9 py-2 sm:py-2.5 text-sm text-white bg-white/[0.07] border border-white/15 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400/60 backdrop-blur-md transition-all placeholder:text-white/55"
          />
          <Search className="pointer-events-none absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/65" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onAdvancedSearchClick}
          aria-label="Discover and Filter Titles"
          className={`p-2.5 rounded-full border transition-colors shrink-0 cursor-pointer ${
            activeView === 'search'
              ? 'bg-indigo-600 border-indigo-400/60 text-white'
              : 'text-white/75 hover:text-white bg-white/[0.07] border-white/15 hover:bg-white/15'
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
                  ? 'text-indigo-300 bg-indigo-500/20'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <Bookmark className={`w-5 h-5 sm:w-6 sm:h-6 ${activeView === 'watchlist' ? 'fill-indigo-400 text-indigo-400' : ''}`} />
              <span className="hidden lg:inline text-xs font-semibold uppercase tracking-wider">Watchlist</span>
            </button>

            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-4 border-l border-white/15">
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
                      activeView === 'profile' ? 'border-indigo-400' : 'border-white/25'
                    }`}
                  />
                ) : (
                  <div className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center bg-white/10 text-white/80 ${
                    activeView === 'profile' ? 'border-indigo-400 text-indigo-300' : 'border-white/25'
                  }`}>
                    <UserIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                )}
              </button>
              <button 
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="p-2 text-white/70 hover:text-rose-300 transition-colors hidden sm:block cursor-pointer"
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
            className="flex items-center gap-2 px-3 sm:px-6 py-2 sm:py-2.5 bg-white/12 hover:bg-white/20 text-white text-xs font-bold uppercase tracking-widest rounded-full transition-all border border-white/20 cursor-pointer"
          >
            <UserIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}
      </div>
      </nav>
      {bottomBar && (
        <div className="px-3 sm:px-6 lg:px-12 border-t border-white/[0.07]">
          {bottomBar}
        </div>
      )}
    </header>
  );
}

