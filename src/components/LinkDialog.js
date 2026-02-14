import React, { useState, useEffect } from 'react';
import { X, ExternalLink, FileText } from 'lucide-react';

export default function LinkDialog({ isOpen, onClose, onInsert, onRemove, existingLink = null }) {
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [linkType, setLinkType] = useState('regular'); // 'regular' or 'article'
  const [articleNumber, setArticleNumber] = useState('');
  
  // Helper function to build article URL
  const buildArticleUrl = (articleNum) => {
    return `https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article=${articleNum}`;
  };

  useEffect(() => {
    if (isOpen) {
      if (existingLink) {
        const href = existingLink.href || '';
        // Check if it's an article link
        const articleMatch = href.match(/article=(\d+)$/);
        if (articleMatch) {
          setLinkType('article');
          setArticleNumber(articleMatch[1]);
          setText(existingLink.text || `Article ${articleMatch[1]}`);
        } else {
          setLinkType('regular');
          setUrl(href);
          setText(existingLink.text || '');
        }
        setOpenInNewTab(existingLink.target === '_blank');
      } else {
        // Get selected text
        const selection = window.getSelection();
        const selectedText = selection.toString().trim();
        setText(selectedText);
        setUrl('');
        setArticleNumber('');
        setLinkType('regular');
      }
    }
  }, [isOpen, existingLink]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    let finalUrl = '';
    let finalText = text.trim();
    
    if (linkType === 'article') {
      if (articleNumber.trim()) {
        finalUrl = buildArticleUrl(articleNumber.trim());
        if (!finalText) {
          finalText = `Article ${articleNumber.trim()}`;
        }
      } else {
        return; // Article number is required
      }
    } else {
      if (url.trim()) {
        finalUrl = url.trim();
        if (!finalText) {
          finalText = finalUrl;
        }
      } else {
        return; // URL is required
      }
    }
    
    if (finalUrl) {
      onInsert({
        url: finalUrl,
        text: finalText,
        target: openInNewTab ? '_blank' : '_self'
      });
      handleClose();
    }
  };

  const handleClose = () => {
    setUrl('');
    setText('');
    setArticleNumber('');
    setLinkType('regular');
    setOpenInNewTab(true);
    onClose();
  };

  const handleRemove = () => {
    onRemove();
    handleClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-800">
            {existingLink ? 'Edit Link' : 'Insert Link'}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Link Type Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Link Type
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLinkType('regular')}
                className={`flex-1 px-3 py-2 rounded-md border transition-colors flex items-center justify-center gap-2 ${
                  linkType === 'regular'
                    ? 'bg-blue-100 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <ExternalLink size={16} />
                <span className="text-sm font-medium">Regular Link</span>
              </button>
              <button
                type="button"
                onClick={() => setLinkType('article')}
                className={`flex-1 px-3 py-2 rounded-md border transition-colors flex items-center justify-center gap-2 ${
                  linkType === 'article'
                    ? 'bg-blue-100 border-blue-500 text-blue-700'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FileText size={16} />
                <span className="text-sm font-medium">Article Link</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Link Text
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={linkType === 'article' ? 'Article title (optional)' : 'Link text'}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {linkType === 'article' ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Article Number
              </label>
              <input
                type="text"
                value={articleNumber}
                onChange={(e) => {
                  // Only allow numbers
                  const value = e.target.value.replace(/\D/g, '');
                  setArticleNumber(value);
                  // Auto-update text if empty
                  if (!text && value) {
                    setText(`Article ${value}`);
                  }
                }}
                placeholder="Enter article number (e.g., 18949)"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="mt-1 text-xs text-gray-500">
                <span className="block mb-1">The link will be:</span>
                <span className="block break-all word-break-break-all text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-200">
                  https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article={articleNumber || 'NUMBER'}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                URL
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <div className="flex items-center">
            <input
              type="checkbox"
              id="newTab"
              checked={openInNewTab}
              onChange={(e) => setOpenInNewTab(e.target.checked)}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="newTab" className="ml-2 text-sm text-gray-700 flex items-center gap-1">
              <ExternalLink size={14} />
              Open in new tab
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors font-medium"
            >
              {existingLink ? 'Update Link' : 'Insert Link'}
            </button>
            {existingLink && (
              <button
                type="button"
                onClick={handleRemove}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-medium"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

