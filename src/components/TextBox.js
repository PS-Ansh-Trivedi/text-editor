import React, { useState, useRef, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import ArticleLink from '../extensions/ArticleLinkExtension';

export default function TextBox({
  id,
  x,
  y,
  width,
  height,
  borderColor,
  backgroundColor,
  showBorder,
  content,
  isSelected,
  isEditing,
  fontSize,
  onUpdate,
  onSelect,
  onDelete,
  onStartEdit,
  editorBounds,
  onEditorReady,
}) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState(null);
  const containerRef = useRef(null);

  // Create independent TipTap editor instance for this text box
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        underline: false, // Disable underline from StarterKit to avoid duplicate with Underline extension below
        // Use default list extensions
        bulletList: {},
        orderedList: {},
        listItem: {},
      }),
      Link.configure({
        openOnClick: true,
        HTMLAttributes: {
          class: 'link',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph', 'listItem'],
      }),
      Underline,
      ArticleLink, // Auto-convert #=OpenArticle=#/[number] to clickable links
    ],
    content: content || '<p></p>',
    editorProps: {
      attributes: {
        class: 'textbox-editor focus:outline-none',
      },
    },
    onUpdate: ({ editor }) => {
      // Save content changes
      if (onUpdate) {
        onUpdate(id, { content: editor.getJSON() });
      }
    },
  });

  // Expose editor instance to parent when ready
  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(id, editor);
    }
    return () => {
      if (onEditorReady) {
        onEditorReady(id, null);
      }
    };
  }, [editor, id, onEditorReady]);

  // Auto-resize text box to fit content
  useEffect(() => {
    if (!editor || !containerRef.current) return;

    const updateHeight = () => {
      const editorElement = containerRef.current?.querySelector('.ProseMirror');
      if (!editorElement) return;

      // Get the actual content height
      const contentHeight = editorElement.scrollHeight;
      const padding = 16; // 8px top + 8px bottom padding
      const minHeight = 100; // Minimum height for text box

      // Calculate new height (content + padding)
      const newHeight = Math.max(minHeight, contentHeight + padding + 20); // +20 for some extra space

      // Only update if height changed significantly (avoid render loops)
      if (Math.abs(newHeight - height) > 5) {
        // Constrain within editor bounds
        const maxHeight = editorBounds ? editorBounds.height - y : newHeight;
        const constrainedHeight = Math.min(newHeight, maxHeight);

        onUpdate(id, { height: constrainedHeight });
      }
    };

    // Update height when content changes
    editor.on('update', updateHeight);

    // Initial height calculation
    setTimeout(updateHeight, 100);

    return () => {
      editor.off('update', updateHeight);
    };
  }, [editor, height, y, editorBounds, id, onUpdate]);

  // Handle mouse down on container (for dragging)
  const handleMouseDown = (e) => {
    if (isEditing) return; // Don't drag when editing

    // Check if clicking on a resize handle
    if (e.target.classList.contains('resize-handle')) {
      return; // Let resize handle handle it
    }

    e.preventDefault();
    e.stopPropagation();

    onSelect(id);

    const startX = e.clientX - x;
    const startY = e.clientY - y;
    setIsDragging(true);

    const handleMouseMove = (moveEvent) => {
      if (!editorBounds) return;

      let newX = moveEvent.clientX - startX;
      let newY = moveEvent.clientY - startY;

      // Clamp within editor bounds
      newX = Math.max(0, Math.min(newX, editorBounds.width - width));
      newY = Math.max(0, Math.min(newY, editorBounds.height - height));

      onUpdate(id, { x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Handle resize
  const handleResizeMouseDown = (e, handle) => {
    e.preventDefault();
    e.stopPropagation();

    setIsResizing(true);
    setResizeHandle(handle);

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = width;
    const startHeight = height;
    const startPosX = x;
    const startPosY = y;

    const handleMouseMove = (moveEvent) => {
      if (!editorBounds) return;

      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newX = startPosX;
      let newY = startPosY;

      // Handle different resize directions
      if (handle.includes('e')) {
        newWidth = Math.max(100, Math.min(startWidth + deltaX, editorBounds.width - startPosX));
      }
      if (handle.includes('w')) {
        const maxDelta = Math.min(deltaX, startPosX);
        const minDelta = Math.max(deltaX, -(editorBounds.width - startPosX - startWidth));
        const clampedDelta = Math.max(minDelta, Math.min(maxDelta, deltaX));
        newWidth = Math.max(100, startWidth - clampedDelta);
        newX = startPosX + (startWidth - newWidth);
      }
      if (handle.includes('s')) {
        newHeight = Math.max(60, Math.min(startHeight + deltaY, editorBounds.height - startPosY));
      }
      if (handle.includes('n')) {
        const maxDelta = Math.min(deltaY, startPosY);
        const minDelta = Math.max(deltaY, -(editorBounds.height - startPosY - startHeight));
        const clampedDelta = Math.max(minDelta, Math.min(maxDelta, deltaY));
        newHeight = Math.max(60, startHeight - clampedDelta);
        newY = startPosY + (startHeight - newHeight);
      }

      onUpdate(id, { x: newX, y: newY, width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      setResizeHandle(null);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Handle double click to enter edit mode
  const handleDoubleClick = (e) => {
    e.stopPropagation();
    onStartEdit(id);
    // Focus the editor
    setTimeout(() => {
      if (editor) {
        editor.commands.focus();
      }
    }, 0);
  };

  // Resize handles configuration
  const resizeHandles = [
    { position: 'nw', cursor: 'nw-resize', style: { top: -4, left: -4 } },
    { position: 'n', cursor: 'n-resize', style: { top: -4, left: '50%', transform: 'translateX(-50%)' } },
    { position: 'ne', cursor: 'ne-resize', style: { top: -4, right: -4 } },
    { position: 'e', cursor: 'e-resize', style: { top: '50%', right: -4, transform: 'translateY(-50%)' } },
    { position: 'se', cursor: 'se-resize', style: { bottom: -4, right: -4 } },
    { position: 's', cursor: 's-resize', style: { bottom: -4, left: '50%', transform: 'translateX(-50%)' } },
    { position: 'sw', cursor: 'sw-resize', style: { bottom: -4, left: -4 } },
    { position: 'w', cursor: 'w-resize', style: { top: '50%', left: -4, transform: 'translateY(-50%)' } },
  ];

  return (
    <div
      ref={containerRef}
      className="textbox-container"
      style={{
        position: 'absolute',
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
        border: showBorder
          ? `2px solid ${isEditing ? '#10b981' : (isSelected ? '#3b82f6' : borderColor)}`
          : isEditing
            ? '2px solid #10b981'
            : (isSelected ? '2px solid #3b82f6' : 'none'),
        backgroundColor: backgroundColor,
        cursor: isEditing ? 'text' : (isDragging ? 'grabbing' : 'grab'),
        boxShadow: isSelected ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
        zIndex: isSelected ? 1000 : 100,
        overflow: 'auto',
        boxSizing: 'border-box',
      }}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
    >
      {/* Editor Content */}
      <div
        className="textbox-content-wrapper"
        style={{
          padding: '8px',
          fontSize: `${fontSize * 37.8}px`,
          height: 'auto', // Changed from calc(100% - 16px) to auto for better content fitting
          overflow: 'visible', // Changed from conditional to always visible
          pointerEvents: isEditing ? 'auto' : 'none',
          boxSizing: 'border-box',
        }}
        onClick={(e) => {
          if (isEditing && editor) {
            e.stopPropagation();
            editor.commands.focus();
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Resize Handles - only show when selected and not editing */}
      {isSelected && !isEditing && resizeHandles.map((handle) => (
        <div
          key={handle.position}
          className="resize-handle"
          style={{
            position: 'absolute',
            width: '8px',
            height: '8px',
            backgroundColor: '#3b82f6',
            border: '1px solid white',
            cursor: handle.cursor,
            zIndex: 1001,
            ...handle.style,
          }}
          onMouseDown={(e) => handleResizeMouseDown(e, handle.position)}
        />
      ))}
    </div>
  );
}
