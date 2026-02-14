import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, Type } from 'lucide-react';

/**
 * Canonical style values - single source of truth
 * Maps directly to HTML block element tag names
 */
const CANONICAL_STYLES = {
  NORMAL: 'normal',      // Maps to <p>
  H1: 'h1',
  H2: 'h2',
  H3: 'h3',
  BLOCKQUOTE: 'blockquote',
};

/**
 * Valid block-level HTML tags that we support
 */
const BLOCK_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'blockquote']);

const paragraphStyles = [
  { value: CANONICAL_STYLES.NORMAL, label: 'Normal', tag: 'p' },
  { value: CANONICAL_STYLES.H1, label: 'Heading 1', tag: 'h1' },
  { value: CANONICAL_STYLES.H2, label: 'Heading 2', tag: 'h2' },
  { value: CANONICAL_STYLES.H3, label: 'Heading 3', tag: 'h3' },
  { value: CANONICAL_STYLES.BLOCKQUOTE, label: 'Quote', tag: 'blockquote' },
];

/**
 * Normalizes a style value to canonical form
 * Handles variations: 'p' -> 'normal', 'paragraph' -> 'normal', etc.
 */
const normalizeStyle = (style) => {
  if (!style) return CANONICAL_STYLES.NORMAL;
  const lower = String(style).toLowerCase();
  if (lower === 'p' || lower === 'paragraph') return CANONICAL_STYLES.NORMAL;
  if (BLOCK_TAGS.has(lower)) return lower;
  return CANONICAL_STYLES.NORMAL;
};

/**
 * Finds the block-level parent element of a given node
 * Traverses up the DOM tree until a valid block element is found
 * 
 * FIX: Previous implementation stopped at first ELEMENT_NODE, which could be
 * a span or other inline element. This fix ensures we find the actual block parent.
 */
const findBlockParent = (node) => {
  let current = node;
  
  // First, ensure we start from an element node
  while (current && current.nodeType !== Node.ELEMENT_NODE) {
    current = current.parentNode;
  }
  
  if (!current) return null;
  
  // Traverse up until we find a block-level element
  while (current) {
    const tagName = current.tagName?.toLowerCase();
    
    // Found a valid block element
    if (tagName && BLOCK_TAGS.has(tagName)) {
      return current;
    }
    
    // Stop at body/html to avoid infinite loops
    if (current.tagName === 'BODY' || current.tagName === 'HTML') {
      return null;
    }
    
    current = current.parentNode;
  }
  
  return null;
};

/**
 * Detects the current block style from DOM selection
 * Returns canonical style value or null if detection fails
 */
const detectStyleFromSelection = () => {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return null;
  }
  
  const range = selection.getRangeAt(0);
  const blockElement = findBlockParent(range.commonAncestorContainer);
  
  if (!blockElement) {
    return null;
  }
  
  const tagName = blockElement.tagName?.toLowerCase();
  if (tagName === 'p') {
    return CANONICAL_STYLES.NORMAL;
  }
  
  return BLOCK_TAGS.has(tagName) ? tagName : null;
};

export default function ParagraphStyleDropdown({ onStyleChange, currentStyle: propCurrentStyle }) {
  const [isOpen, setIsOpen] = useState(false);
  const [internalStyle, setInternalStyle] = useState(CANONICAL_STYLES.NORMAL);
  const dropdownRef = useRef(null);
  const selectionUpdateTimeoutRef = useRef(null);

  /**
   * FIX: Determine if component is controlled or uncontrolled
   * If propCurrentStyle is provided, component is fully controlled
   * Otherwise, component manages its own state via selectionchange
   */
  const isControlled = propCurrentStyle !== undefined && propCurrentStyle !== null;

  /**
   * FIX: Single source of truth for current style
   * Normalize prop value if controlled, otherwise use normalized internal state
   */
  const currentStyle = normalizeStyle(isControlled ? propCurrentStyle : internalStyle);

  /**
   * FIX: Throttled selection change handler
   * Prevents excessive updates and race conditions
   * Ignores updates when dropdown is open or selection is outside editor
   */
  const handleSelectionChange = useCallback(() => {
    // Ignore if controlled (parent manages state)
    if (isControlled) return;
    
    // Ignore if dropdown is open (prevents overwriting user selection)
    if (isOpen) return;
    
    // Clear any pending update
    if (selectionUpdateTimeoutRef.current) {
      clearTimeout(selectionUpdateTimeoutRef.current);
    }
    
    // Throttle updates to prevent excessive re-renders
    selectionUpdateTimeoutRef.current = setTimeout(() => {
      const detectedStyle = detectStyleFromSelection();
      if (detectedStyle) {
        setInternalStyle(detectedStyle);
      }
    }, 100); // 100ms throttle
  }, [isControlled, isOpen]);

  /**
   * FIX: Only register selectionchange listener in uncontrolled mode
   * Controlled components should not listen to DOM selection changes
   */
  useEffect(() => {
    if (isControlled) {
      // Controlled mode: parent manages state, no DOM listening needed
      return;
    }

    // Uncontrolled mode: listen to selection changes
    document.addEventListener('selectionchange', handleSelectionChange);
    
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      if (selectionUpdateTimeoutRef.current) {
        clearTimeout(selectionUpdateTimeoutRef.current);
      }
    };
  }, [isControlled, handleSelectionChange]);

  /**
   * Close dropdown when clicking outside
   */
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  /**
   * FIX: Remove setTimeout hack - apply style synchronously
   * Previous 50ms delay caused race conditions and stale state
   */
  const handleStyleSelect = (style) => {
    setIsOpen(false);
    
    // Apply style immediately without delay
    if (onStyleChange) {
      onStyleChange(style.value);
    }
  };

  /**
   * FIX: Simplified label lookup using canonical style values
   * No more ambiguous normalization - direct mapping
   */
  const getCurrentLabel = () => {
    const style = paragraphStyles.find(s => s.value === currentStyle);
    return style?.label || 'Normal';
  };

  const currentLabel = getCurrentLabel();

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="px-3 py-1.5 hover:bg-gray-100 rounded transition-colors flex items-center gap-1 sm:gap-2 text-gray-700 border border-gray-300"
        title="Paragraph Style"
      >
        <Type size={18} />
        <span className="text-xs sm:text-sm font-medium hidden sm:inline min-w-[80px] text-left">
          {currentLabel}
        </span>
        <ChevronDown size={14} className={isOpen ? 'transform rotate-180' : ''} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-[100] min-w-[160px]">
          {paragraphStyles.map((style) => {
            /**
             * FIX: Deterministic active state detection
             * Compare canonical values directly - no normalization needed here
             * since currentStyle is already normalized
             */
            const isActive = currentStyle === style.value;
            
            return (
              <button
                key={style.value}
                type="button"
                onClick={() => handleStyleSelect(style)}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors first:rounded-t-md last:rounded-b-md ${
                  isActive ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-700'
                }`}
              >
                {style.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
