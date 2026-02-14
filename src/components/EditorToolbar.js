import React from 'react';
import {
  Bold, Italic, Underline, Type, Image,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link, Table2, Square
} from 'lucide-react';
import ParagraphStyleDropdown from './ParagraphStyleDropdown';

export default function EditorToolbar({
  isBold,
  isItalic,
  isUnderline,
  fontSize,
  onStyleChange,
  onIncreaseFontSize,
  onDecreaseFontSize,
  onImageUpload,
  onAlignmentChange,
  currentAlignment,
  onLinkClick,
  onTableClick,
  onListClick,
  selectedImageId,
  currentParagraphStyle,
  onParagraphStyleChange,
  isBulletList,
  isOrderedList,
  onTextBoxClick
}) {
  return (
    <div className="bg-white border-b border-gray-200 px-2 sm:px-3 lg:px-4 py-2 sm:py-3">
      <div className="flex flex-wrap items-center gap-0.5 sm:gap-1">
        {/* Paragraph Style Dropdown */}
        <ParagraphStyleDropdown
          onStyleChange={onParagraphStyleChange || onStyleChange}
          currentStyle={currentParagraphStyle || 'normal'}
        />

        {/* Text Formatting Group */}
        <div className="flex items-center border-r border-gray-200 pr-1 mr-1">
          <button
            onClick={() => onStyleChange('bold')}
            className={`px-1.5 sm:px-2 py-1.5 rounded transition-colors ${isBold
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Bold (Ctrl+B)"
          >
            <Bold size={18} strokeWidth={2.5} />
          </button>

          <button
            onClick={() => onStyleChange('italic')}
            className={`px-1.5 sm:px-2 py-1.5 rounded transition-colors ${isItalic
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Italic (Ctrl+I)"
          >
            <Italic size={18} strokeWidth={2.5} />
          </button>

          <button
            onClick={() => onStyleChange('underline')}
            className={`px-1.5 sm:px-2 py-1.5 rounded transition-colors ${isUnderline
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Underline (Ctrl+U)"
          >
            <Underline size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Text Alignment Group */}
        <div className="flex items-center border-r border-gray-200 pr-1 mr-1">
          <button
            onClick={() => onAlignmentChange('left')}
            className={`px-1.5 py-1.5 rounded transition-colors ${currentAlignment === 'left'
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Align Left"
          >
            <AlignLeft size={18} strokeWidth={2.5} />
          </button>
          <button
            onClick={() => onAlignmentChange('center')}
            className={`px-1.5 py-1.5 rounded transition-colors ${currentAlignment === 'center'
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Align Center"
          >
            <AlignCenter size={18} strokeWidth={2.5} />
          </button>
          <button
            onClick={() => onAlignmentChange('right')}
            className={`px-1.5 py-1.5 rounded transition-colors ${currentAlignment === 'right'
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Align Right"
          >
            <AlignRight size={18} strokeWidth={2.5} />
          </button>
          <button
            onClick={() => onAlignmentChange('justify')}
            className={`px-1.5 py-1.5 rounded transition-colors ${currentAlignment === 'justify'
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Justify"
          >
            <AlignJustify size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Lists Group */}
        <div className="flex items-center border-r border-gray-200 pr-1 mr-1">
          <button
            onClick={() => onListClick('unordered')}
            className={`px-1.5 py-1.5 rounded transition-colors ${isBulletList
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Bullet List"
          >
            <List size={18} strokeWidth={2.5} />
          </button>
          <button
            onClick={() => onListClick('ordered')}
            className={`px-1.5 py-1.5 rounded transition-colors ${isOrderedList
                ? 'bg-blue-100 text-blue-700 border border-blue-300'
                : 'hover:bg-gray-100 text-gray-700'
              }`}
            title="Numbered List"
          >
            <ListOrdered size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Font Size Control */}
        <div className="flex items-center gap-0.5 border-r border-gray-200 pr-1 mr-1">
          <button
            onClick={onDecreaseFontSize}
            className="w-7 h-7 flex items-center justify-center hover:bg-gray-100 rounded border border-gray-300 text-gray-700 font-bold transition-colors text-sm"
            title="Decrease font size"
          >
            −
          </button>
          <div className="min-w-[60px] px-1.5 py-1.5 text-center bg-gray-50 border border-gray-300 rounded text-xs font-medium text-gray-700">
            {fontSize.toFixed(1)} cm
          </div>
          <button
            onClick={onIncreaseFontSize}
            className="w-7 h-7 flex items-center justify-center hover:bg-gray-100 rounded border border-gray-300 text-gray-700 font-bold transition-colors text-sm"
            title="Increase font size"
          >
            +
          </button>
        </div>

        {/* Link Button */}
        <button
          onClick={onLinkClick}
          className="px-1.5 py-1.5 hover:bg-gray-100 rounded transition-colors text-gray-700 border border-gray-300"
          title="Insert Link"
        >
          <Link size={18} />
        </button>

        {/* Table Button */}
        <button
          onClick={onTableClick}
          className="px-1.5 py-1.5 hover:bg-gray-100 rounded transition-colors text-gray-700 border border-gray-300"
          title="Insert Table"
        >
          <Table2 size={18} />
        </button>

        {/* Text Box Button */}
        <button
          onClick={onTextBoxClick}
          className="px-1.5 py-1.5 hover:bg-gray-100 rounded transition-colors text-gray-700 border border-gray-300"
          title="Insert Text Box"
        >
          <Square size={18} />
        </button>

        {/* Image Upload */}
        <button
          onClick={onImageUpload}
          className="px-1.5 py-1.5 hover:bg-gray-100 rounded transition-colors text-gray-700 border border-gray-300"
          title="Insert Image"
        >
          <Image size={18} />
        </button>
      </div>
    </div>
  );
}

