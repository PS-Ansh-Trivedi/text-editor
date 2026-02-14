import React from 'react';
import { Trash2, Palette } from 'lucide-react';

export default function TextBoxControls({
    borderColor,
    backgroundColor,
    showBorder,
    onBorderColorChange,
    onBackgroundColorChange,
    onBorderToggle,
    onDelete,
}) {
    return (
        <div className="bg-white border-b border-gray-200 px-3 sm:px-4 lg:px-6 py-2 sm:py-3">
            <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1 text-xs text-gray-600">
                    <Palette size={14} />
                    <span className="hidden sm:inline">Text Box Styling:</span>
                </div>

                {/* Border Toggle */}
                <div className="flex items-center gap-1 sm:gap-2">
                    <label className="flex items-center gap-1 text-xs sm:text-sm text-gray-700 font-medium cursor-pointer">
                        <input
                            type="checkbox"
                            checked={showBorder}
                            onChange={(e) => onBorderToggle(e.target.checked)}
                            className="w-4 h-4 cursor-pointer"
                        />
                        <span>Border</span>
                    </label>
                </div>

                {/* Border Color Picker - only show if border is enabled */}
                {showBorder && (
                    <div className="flex items-center gap-1 sm:gap-2">
                        <label className="text-xs sm:text-sm text-gray-700 font-medium">
                            Color:
                        </label>
                        <input
                            type="color"
                            value={borderColor}
                            onChange={(e) => onBorderColorChange(e.target.value)}
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded border border-gray-300 cursor-pointer"
                            title="Border color"
                        />
                    </div>
                )}

                {/* Background Color Picker */}
                <div className="flex items-center gap-1 sm:gap-2">
                    <label className="text-xs sm:text-sm text-gray-700 font-medium">
                        Background:
                    </label>
                    <input
                        type="color"
                        value={backgroundColor}
                        onChange={(e) => onBackgroundColorChange(e.target.value)}
                        className="w-8 h-8 sm:w-10 sm:h-10 rounded border border-gray-300 cursor-pointer"
                        title="Background color"
                    />
                </div>

                {/* Delete Button */}
                <button
                    onClick={onDelete}
                    className="ml-auto px-2 sm:px-3 py-1.5 hover:bg-red-100 rounded transition-colors text-red-600 border border-red-300 text-xs sm:text-sm font-medium flex items-center gap-1"
                    title="Delete text box"
                >
                    <Trash2 size={16} />
                    <span className="hidden sm:inline">Delete</span>
                </button>
            </div>
        </div>
    );
}
