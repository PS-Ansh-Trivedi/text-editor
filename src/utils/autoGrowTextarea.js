/**
 * Simple utility to make textareas auto-grow vertically
 * Automatically adjusts height as user types, up to max height
 * Usage: Call this function with a textarea element reference
 * 
 * @param {HTMLTextAreaElement} textarea - The textarea element to make auto-grow
 * @returns {Function} Cleanup function to remove event listeners
 */
export const setupAutoGrow = (textarea) => {
  if (!textarea) return () => {};

  const minHeight = 170; // matches CSS min-height
  const maxHeight = 375; // matches CSS max-height

  const adjustHeight = () => {
    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto';
    
    // Calculate new height based on content
    const scrollHeight = textarea.scrollHeight;
    
    // Set height within bounds (min to max)
    const newHeight = Math.min(Math.max(scrollHeight, minHeight), maxHeight);
    textarea.style.height = `${newHeight}px`;
    
    // Show scrollbar only if content exceeds max height
    if (scrollHeight > maxHeight) {
      textarea.style.overflowY = 'auto';
    } else {
      textarea.style.overflowY = 'hidden';
    }
  };

  // Adjust on input (typing)
  textarea.addEventListener('input', adjustHeight);
  
  // Adjust on mount/initial load
  adjustHeight();

  // Return cleanup function
  return () => {
    textarea.removeEventListener('input', adjustHeight);
  };
};

