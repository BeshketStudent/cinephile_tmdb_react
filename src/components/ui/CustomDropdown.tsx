import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';

interface Option {
  id: string | number;
  label: string;
}

interface CustomDropdownProps {
  options: Option[];
  value: string | number | null;
  onChange: (value: any) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

export default function CustomDropdown({
  options,
  value,
  onChange,
  placeholder = 'Select option',
  label,
  className = '',
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const typeBufferRef = useRef('');
  const typeTimeoutRef = useRef<number | null>(null);

  const selectedOption = options.find((opt) => opt.id === value);

  const scrollOptionIntoView = useCallback((index: number, alignTop = false) => {
    const listEl = listRef.current;
    const itemEl = optionRefs.current[index];
    if (!listEl || !itemEl) return;

    if (alignTop) {
      listEl.scrollTo({
        top: Math.max(0, itemEl.offsetTop - 4),
        behavior: 'smooth',
      });
      return;
    }

    const itemTop = itemEl.offsetTop;
    const itemBottom = itemTop + itemEl.offsetHeight;
    const viewTop = listEl.scrollTop;
    const viewBottom = viewTop + listEl.clientHeight;

    if (itemTop < viewTop) {
      listEl.scrollTo({ top: Math.max(0, itemTop - 4), behavior: 'smooth' });
    } else if (itemBottom > viewBottom) {
      listEl.scrollTo({ top: itemBottom - listEl.clientHeight + 4, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(event: PointerEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (typeTimeoutRef.current !== null) {
        window.clearTimeout(typeTimeoutRef.current);
      }
    };
  }, []);

  // When opening, focus the list and highlight currently selected option
  useEffect(() => {
    if (isOpen) {
      const selectedIdx = options.findIndex((opt) => opt.id === value);
      setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
      requestAnimationFrame(() => {
        listRef.current?.focus({ preventScroll: true });
        if (selectedIdx >= 0) {
          scrollOptionIntoView(selectedIdx, false);
        }
      });
    } else {
      typeBufferRef.current = '';
      setHighlightedIndex(-1);
    }
  }, [isOpen, options, value, scrollOptionIntoView]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      } else if (e.key.length === 1 && /^[a-z0-9]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setIsOpen(true);
        const char = e.key.toLowerCase();
        const matchIndex = options.findIndex((opt) => opt.label.toLowerCase().startsWith(char));
        if (matchIndex !== -1) {
          requestAnimationFrame(() => {
            setHighlightedIndex(matchIndex);
            scrollOptionIntoView(matchIndex, true);
          });
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (highlightedIndex + 1) % options.length;
      setHighlightedIndex(next);
      scrollOptionIntoView(next);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = highlightedIndex <= 0 ? options.length - 1 : highlightedIndex - 1;
      setHighlightedIndex(prev);
      scrollOptionIntoView(prev);
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      if (highlightedIndex >= 0 && highlightedIndex < options.length) {
        e.preventDefault();
        onChange(options[highlightedIndex].id);
        setIsOpen(false);
      }
      return;
    }

    // Letter/number typeahead: jump & scroll without hiding any options
    if (e.key.length === 1 && /^[a-z0-9]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      const char = e.key.toLowerCase();

      if (typeTimeoutRef.current !== null) {
        window.clearTimeout(typeTimeoutRef.current);
      }

      const isRepeatedSameLetter = typeBufferRef.current === char;
      const nextQuery = isRepeatedSameLetter ? char : typeBufferRef.current + char;
      typeBufferRef.current = nextQuery;

      typeTimeoutRef.current = window.setTimeout(() => {
        typeBufferRef.current = '';
      }, 700);

      let matchIndex = -1;

      if (isRepeatedSameLetter) {
        // Cycle to the next option starting with this letter (e.g., W -> War -> Western)
        const startSearch = highlightedIndex >= 0 ? highlightedIndex + 1 : 0;
        for (let offset = 0; offset < options.length; offset++) {
          const idx = (startSearch + offset) % options.length;
          if (options[idx].label.toLowerCase().startsWith(char)) {
            matchIndex = idx;
            break;
          }
        }
      } else {
        // Match typed prefix first; fall back to single letter if multi-char prefix has no match
        matchIndex = options.findIndex((opt) => opt.label.toLowerCase().startsWith(nextQuery));
        if (matchIndex === -1 && nextQuery.length > 1) {
          typeBufferRef.current = char;
          matchIndex = options.findIndex((opt) => opt.label.toLowerCase().startsWith(char));
        }
      }

      if (matchIndex !== -1) {
        setHighlightedIndex(matchIndex);
        scrollOptionIntoView(matchIndex, true);
      }
    }
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef} onKeyDown={handleKeyDown}>
      {label && (
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/65 mb-2 block">
          {label}
        </span>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-3 bg-white/[0.07] border border-white/15 rounded-xl px-4 py-2.5 text-xs sm:text-[11px] font-bold uppercase tracking-widest text-white/85 hover:bg-white/12 hover:border-white/25 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-400/50 cursor-pointer"
      >
        <span className={selectedOption ? 'text-white' : ''}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 text-white/75 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="absolute z-50 w-full mt-2 bg-[#0d0d10] border border-white/15 rounded-xl shadow-2xl overflow-hidden backdrop-blur-xl"
          >
            <div
              ref={listRef}
              tabIndex={-1}
              role="listbox"
              className="max-h-60 overflow-y-auto custom-scrollbar p-1 outline-none relative"
            >
              {options.map((option, index) => {
                const isSelected = option.id === value;
                const isHighlighted = index === highlightedIndex;
                return (
                  <button
                    key={option.id}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => {
                      onChange(option.id);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-3 sm:py-2.5 rounded-lg text-left text-xs sm:text-[11px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600/25 text-indigo-300'
                        : isHighlighted
                        ? 'bg-white/12 text-white'
                        : 'text-white/75 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <span>{option.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
