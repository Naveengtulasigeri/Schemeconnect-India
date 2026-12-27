/**
 * SchemeConnect India - Typing Auto-Suggestion Input Component
 * Displays previously entered values as interactive dropdown suggestions while typing
 * without auto-filling the entire form or preventing new entries.
 */

import React, { useState, useRef, useEffect, useId } from 'react';
import { History } from 'lucide-react';
import { filterSuggestions } from '../../utils/autofillSuggestions.ts';

interface SuggestionInputProps {
  type?: 'text' | 'number';
  name?: string;
  autoComplete?: string;
  value: string | number;
  onChange: (value: string) => void;
  onSelectSuggestion?: (value: string) => void;
  suggestions?: string[];
  formatSuggestion?: (value: string) => string;
  placeholder?: string;
  className?: string;
  min?: string | number;
  max?: string | number;
  step?: string | number;
}

export const SuggestionInput: React.FC<SuggestionInputProps> = ({
  type = 'text',
  name,
  autoComplete = 'on',
  value,
  onChange,
  onSelectSuggestion,
  suggestions = [],
  formatSuggestion,
  placeholder,
  className = '',
  min,
  max,
  step,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const stringValue = value === undefined || value === null ? '' : String(value);
  const filtered = filterSuggestions(suggestions, stringValue);
  const showDropdown = isOpen && filtered.length > 0;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelect = (selected: string) => {
    if (onSelectSuggestion) {
      onSelectSuggestion(selected);
    } else {
      onChange(selected);
    }
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0 && highlightedIndex < filtered.length) {
      e.preventDefault();
      handleSelect(filtered[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        type={type}
        name={name}
        autoComplete={autoComplete}
        min={min}
        max={max}
        step={step}
        value={stringValue}
        onFocus={() => {
          if (filtered.length > 0) {
            setIsOpen(true);
          }
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setHighlightedIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={className}
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={showDropdown ? listboxId : undefined}
        aria-autocomplete="list"
      />

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-lg py-1 max-h-48 overflow-y-auto animate-in fade-in duration-100"
        >
          <li className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <History className="w-3 h-3" />
            <span>Previously entered</span>
          </li>
          {filtered.map((item, idx) => (
            <li
              key={item}
              role="option"
              aria-selected={idx === highlightedIndex}
              onMouseDown={(e) => {
                // Prevent input blur before selection registers
                e.preventDefault();
                handleSelect(item);
              }}
              onMouseEnter={() => setHighlightedIndex(idx)}
              className={`px-3.5 py-2 text-xs font-semibold cursor-pointer flex items-center justify-between transition-colors ${
                idx === highlightedIndex
                  ? 'bg-blue-50 text-blue-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{formatSuggestion ? formatSuggestion(item) : item}</span>
              <span className="text-[10px] font-medium text-slate-400 ml-2 shrink-0">Use</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
