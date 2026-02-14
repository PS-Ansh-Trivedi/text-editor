import React from 'react';
import { Plus, Minus, Columns, Rows, Trash2, Move, Merge, AlignCenter } from 'lucide-react';

export default function TableControls({ 
  onAddRow, 
  onRemoveRow, 
  onAddColumn, 
  onRemoveColumn,
  onDeleteTable,
  onMergeCells,
  onMergeAndCenter
}) {
  return (
    <div className="bg-white border-b border-gray-200 px-3 sm:px-4 lg:px-6 py-2 sm:py-3">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1 text-xs text-gray-600 bg-blue-50 px-2 py-1 rounded border border-blue-200">
          <Rows size={14} />
          <span className="hidden sm:inline">Table</span>
        </div>
        
        <div className="h-6 w-px bg-gray-300"></div>
        
        <button
          onClick={onAddRow}
          className="px-2 py-1.5 hover:bg-gray-100 rounded transition-colors text-gray-700 border border-gray-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Add Row"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Row</span>
        </button>
        <button
          onClick={onRemoveRow}
          className="px-2 py-1.5 hover:bg-red-100 rounded transition-colors text-red-600 border border-red-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Remove Row"
        >
          <Minus size={14} />
          <span className="hidden sm:inline">Row</span>
        </button>
        <button
          onClick={onAddColumn}
          className="px-2 py-1.5 hover:bg-gray-100 rounded transition-colors text-gray-700 border border-gray-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Add Column"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Column</span>
        </button>
        <button
          onClick={onRemoveColumn}
          className="px-2 py-1.5 hover:bg-red-100 rounded transition-colors text-red-600 border border-red-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Remove Column"
        >
          <Minus size={14} />
          <span className="hidden sm:inline">Column</span>
        </button>
        
        <div className="h-6 w-px bg-gray-300"></div>
        
        <button
          onClick={onMergeCells}
          className="px-2 py-1.5 hover:bg-blue-100 rounded transition-colors text-blue-700 border border-blue-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Merge Selected Cells"
        >
          <Merge size={14} />
          <span className="hidden sm:inline">Merge</span>
        </button>
        <button
          onClick={onMergeAndCenter}
          className="px-2 py-1.5 hover:bg-blue-100 rounded transition-colors text-blue-700 border border-blue-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Merge and Center"
        >
          <Merge size={14} />
          <AlignCenter size={14} />
          <span className="hidden sm:inline">Merge & Center</span>
        </button>
        
        <div className="h-6 w-px bg-gray-300"></div>
        
        <button
          onClick={onDeleteTable}
          className="px-2 py-1.5 hover:bg-red-100 rounded transition-colors text-red-600 border border-red-300 text-xs sm:text-sm font-medium flex items-center gap-1"
          title="Delete Entire Table"
        >
          <Trash2 size={14} />
          <span className="hidden sm:inline">Delete Table</span>
        </button>
      </div>
    </div>
  );
}

