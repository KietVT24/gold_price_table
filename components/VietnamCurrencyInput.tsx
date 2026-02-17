// components/VietnamCurrencyInput.tsx
'use client';

import { useRef, useLayoutEffect } from 'react';

interface VietnamCurrencyInputProps {
  value: string;
  onChange: (rawValue: string) => void;
  placeholder?: string;
  className?: string;
}

function formatNumber(value: string): string {
  const numbers = value.replace(/\D/g, '');
  if (!numbers) return '';
  return numbers.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function VietnamCurrencyInput({
  value,
  onChange,
  placeholder = "0",
  className = "",
}: VietnamCurrencyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const cursorRef = useRef<number>(0);
  const shouldRestoreCursor = useRef(false);

  // Derive formatted display directly from the raw value prop
  const formatted = formatNumber(value || '');

  const processInput = (input: HTMLInputElement) => {
    const cursorPos = input.selectionStart ?? 0;
    const inputValue = input.value;

    // Count how many actual digits are before cursor
    let digitsBefore = 0;
    for (let i = 0; i < cursorPos; i++) {
      if (inputValue[i] >= '0' && inputValue[i] <= '9') {
        digitsBefore++;
      }
    }

    const rawDigits = inputValue.replace(/\D/g, '');
    const newFormatted = formatNumber(rawDigits);

    // Map digitsBefore back to a position in the new formatted string
    let newCursor = newFormatted.length;
    if (digitsBefore === 0) {
      newCursor = 0;
    } else {
      let d = 0;
      for (let i = 0; i < newFormatted.length; i++) {
        if (newFormatted[i] !== '.') {
          d++;
          if (d === digitsBefore) {
            newCursor = i + 1;
            break;
          }
        }
      }
    }

    shouldRestoreCursor.current = true;
    cursorRef.current = newCursor;
    onChange(rawDigits);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    processInput(e.target);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const allowed = [
      'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Home', 'End',
    ];
    if (allowed.includes(e.key)) return;
    if (e.key.length === 1 && (e.key < '0' || e.key > '9')) {
      e.preventDefault();
    }
  };

  // useLayoutEffect runs synchronously AFTER React updates the DOM
  // but BEFORE the browser paints — perfect timing for cursor restore
  useLayoutEffect(() => {
    if (shouldRestoreCursor.current && inputRef.current) {
      inputRef.current.setSelectionRange(cursorRef.current, cursorRef.current);
      shouldRestoreCursor.current = false;
    }
  });

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      value={formatted}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      placeholder={placeholder}
      className={className}
      autoComplete="off"
    />
  );
}
