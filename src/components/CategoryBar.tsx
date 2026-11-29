import { motion } from 'motion/react';
import { MediaCategory } from '../types';
import { MEDIA_CATEGORIES } from '../services/movieService';

interface CategoryBarProps {
  activeCategory: MediaCategory;
  onChange: (category: MediaCategory) => void;
  layoutId?: string;
  className?: string;
}

export default function CategoryBar({
  activeCategory,
  onChange,
  layoutId = 'active-category-indicator',
  className = '',
}: CategoryBarProps) {
  return (
    <div className={`relative ${className}`}>
      <div
        role="tablist"
        aria-label="Content categories"
        className="flex items-center gap-6 sm:gap-8 overflow-x-auto no-scrollbar pr-8 sm:pr-0"
      >
        {MEDIA_CATEGORIES.map((category) => {
          const isActive = activeCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(category.id)}
              className={`relative shrink-0 whitespace-nowrap py-3 text-[13px] sm:text-sm tracking-[0.01em] transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:text-white focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:rounded-sm ${
                isActive
                  ? 'text-white font-semibold'
                  : 'text-white/70 hover:text-white font-medium'
              }`}
            >
              <span>{category.label}</span>
              {isActive && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                  className="absolute left-0 right-0 bottom-0 h-[2px] bg-indigo-400 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
      {/* Subtle right-edge scroll fade on small viewports */}
      <div className="pointer-events-none sm:hidden absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#050505] to-transparent" />
    </div>
  );
}
