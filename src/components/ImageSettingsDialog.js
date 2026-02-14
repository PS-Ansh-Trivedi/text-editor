import React, { useState, useEffect } from 'react';
import { X, AlignLeft, AlignRight, Square } from 'lucide-react';

export default function ImageSettingsDialog({
  isOpen,
  onClose,
  onSave,
  imageData,
}) {
  const [wrap, setWrap] = useState('none');
  const [caption, setCaption] = useState('');
  const [source, setSource] = useState('');
  const [alt, setAlt] = useState('');

  useEffect(() => {
    if (imageData) {
      setWrap(imageData.wrap || 'none');
      setCaption(imageData.caption || '');
      setSource(imageData.source || '');
      setAlt(imageData.alt || '');
    }
  }, [imageData, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({
      wrap,
      caption,
      source,
      alt: alt || caption, // Use caption as alt if alt is empty
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Image Settings</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Text Wrapping */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Text Wrapping
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setWrap('left')}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded border transition-colors ${
                  wrap === 'left'
                    ? 'bg-blue-100 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
                title="Wrap Left"
              >
                <AlignLeft size={18} />
                <span className="text-sm">Wrap Left</span>
              </button>
              <button
                onClick={() => setWrap('right')}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded border transition-colors ${
                  wrap === 'right'
                    ? 'bg-blue-100 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
                title="Wrap Right"
              >
                <AlignRight size={18} />
                <span className="text-sm">Wrap Right</span>
              </button>
              <button
                onClick={() => setWrap('none')}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded border transition-colors ${
                  wrap === 'none'
                    ? 'bg-blue-100 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
                title="No Wrap"
              >
                <Square size={18} />
                <span className="text-sm">No Wrap</span>
              </button>
            </div>
          </div>

          {/* Caption */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Caption
            </label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Enter image caption..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">
              This will be displayed below the image and used as alt text for accessibility.
            </p>
          </div>

          {/* Source */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Image Source / Attribution
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Enter image source or attribution..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">
              Credit or attribution for the image.
            </p>
          </div>

          {/* Alt Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Alt Text (Accessibility)
            </label>
            <input
              type="text"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Enter alt text (defaults to caption if empty)..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">
              Alternative text for screen readers. If empty, caption will be used.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

