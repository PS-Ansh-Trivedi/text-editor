import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import CustomImage from './extensions/CustomImageExtension';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import FontSize from './extensions/FontSizeExtension';
import ArticleLink from './extensions/ArticleLinkExtension';
import { Trash2, Move } from 'lucide-react';
import EditorToolbar from './components/EditorToolbar';
import LinkDialog from './components/LinkDialog';
import TableDialog from './components/TableDialog';
import TableControls from './components/TableControls';
import TextBox from './components/TextBox';
import TextBoxControls from './components/TextBoxControls';
import ImageLayoutToolbar from './components/ImageLayoutToolbar';

export default function TextEditor() {
  const [fontSize, setFontSize] = useState(0.42); // Global base font (for TextBoxes)
  const [currentFontSize, setCurrentFontSize] = useState(16); // Current font at cursor (px)
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [images, setImages] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [existingLink, setExistingLink] = useState(null);
  const [selectedTablePos, setSelectedTablePos] = useState(null);
  const [isDraggingTable, setIsDraggingTable] = useState(false);
  const fileInputRef = useRef(null);
  const textBoxEditorsRef = useRef(new Map()); // Store all TextBox editor instances

  // Text Box state
  const [textBoxes, setTextBoxes] = useState([]);
  const [selectedTextBoxId, setSelectedTextBoxId] = useState(null);
  const [editingTextBoxId, setEditingTextBoxId] = useState(null);
  const [isCreatingTextBox, setIsCreatingTextBox] = useState(false);
  const [textBoxPreview, setTextBoxPreview] = useState(null);
  const [activeTextBoxEditor, setActiveTextBoxEditor] = useState(null);

  // Initialize TipTap editor with proper table extensions
  const editor = useEditor({
    extensions: [
      StarterKit,
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'tiptap-table',
          style: 'max-width: 100%; width: 100%;',
        },
      }),
      TableRow,
      TableCell,
      TableHeader,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'link',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph', 'listItem'],
      }),
      Underline,
      TextStyle,
      FontSize,
      ArticleLink, // Auto-convert #=OpenArticle=#/[number] to clickable links
      CustomImage.configure({
        inline: true,
        allowBase64: true,
        HTMLAttributes: {
          class: 'editor-image',
        },
      }),
    ],
    content: '<p></p>',
    onUpdate: ({ editor }) => {
      // Track font size when content changes (typing, paste, etc.)
      const attrs = editor.getAttributes('textStyle');
      const size = attrs.fontSize ? parseFloat(attrs.fontSize) : 16;
      setCurrentFontSize(size);
    },
    onSelectionUpdate: ({ editor }) => {
      // Track current font size at cursor/selection
      const attrs = editor.getAttributes('textStyle');
      const size = attrs.fontSize ? parseFloat(attrs.fontSize) : 16;
      setCurrentFontSize(size);
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none',
        style: 'list-style-type: disc;', // Ensure lists have default styling
      },
    },
  });

  // Get current style states - update on editor changes
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [currentAlignment, setCurrentAlignment] = useState('left');
  const [isBulletList, setIsBulletList] = useState(false);
  const [isOrderedList, setIsOrderedList] = useState(false);
  const [isInTable, setIsInTable] = useState(false);
  const [currentParagraphStyle, setCurrentParagraphStyle] = useState('normal');

  // Update toolbar states when editor selection changes
  useEffect(() => {
    if (!editor) return;

    const updateStates = () => {
      // Use active editor (TextBox if editing, main editor otherwise)
      // CRITICAL: Always use main editor if TextBox editor is not available
      const activeEditor = (editingTextBoxId && activeTextBoxEditor && !activeTextBoxEditor.isDestroyed)
        ? activeTextBoxEditor
        : editor;
      if (!activeEditor || activeEditor.isDestroyed) return;

      // CRITICAL: Update paragraph style with intelligent detection
      // Handles case where Enter key creates new line - maintains previous style
      let paragraphStyle = 'normal';
      try {
        const { state } = activeEditor;
        const { $from } = state.selection;

        // Method 1: Direct state inspection (most reliable)
        // Traverse up the document tree to find the block node
        let foundBlock = false;
        for (let depth = $from.depth; depth > 0; depth--) {
          const node = $from.node(depth);
          if (node) {
            if (node.type.name === 'heading') {
              const level = node.attrs.level;
              if (level === 1) {
                paragraphStyle = 'h1';
                foundBlock = true;
                break;
              } else if (level === 2) {
                paragraphStyle = 'h2';
                foundBlock = true;
                break;
              } else if (level === 3) {
                paragraphStyle = 'h3';
                foundBlock = true;
                break;
              }
            } else if (node.type.name === 'blockquote') {
              paragraphStyle = 'blockquote';
              foundBlock = true;
              break;
            } else if (node.type.name === 'paragraph') {
              // Found a paragraph - check if it's empty and if previous block was a heading/quote
              // This handles the case where Enter creates a new paragraph that should maintain style
              const isEmpty = node.textContent.trim() === '';
              if (isEmpty && depth > 0) {
                // Check the previous sibling or parent to see what style was used
                const parent = $from.node(depth - 1);
                if (parent) {
                  // Check if there's a previous heading/blockquote sibling
                  const currentPos = $from.start(depth);
                  const parentStart = $from.start(depth - 1);
                  const currentIndex = $from.index(depth);

                  // If this is not the first child, check previous sibling
                  if (currentIndex > 0) {
                    try {
                      const prevNode = parent.child(currentIndex - 1);
                      if (prevNode) {
                        if (prevNode.type.name === 'heading') {
                          const level = prevNode.attrs.level;
                          if (level === 1) {
                            paragraphStyle = 'h1';
                            foundBlock = true;
                            break;
                          } else if (level === 2) {
                            paragraphStyle = 'h2';
                            foundBlock = true;
                            break;
                          } else if (level === 3) {
                            paragraphStyle = 'h3';
                            foundBlock = true;
                            break;
                          }
                        } else if (prevNode.type.name === 'blockquote') {
                          paragraphStyle = 'blockquote';
                          foundBlock = true;
                          break;
                        }
                      }
                    } catch (e) {
                      // Ignore errors when checking previous sibling
                    }
                  }
                }
              }
              // If we didn't find a previous heading/quote, it's a normal paragraph
              if (!foundBlock) {
                paragraphStyle = 'normal';
                foundBlock = true;
                break;
              }
            }
          }
        }

        // Method 2: Fallback to isActive if direct inspection didn't work
        if (!foundBlock) {
          if (activeEditor.isActive('heading', { level: 1 })) {
            paragraphStyle = 'h1';
          } else if (activeEditor.isActive('heading', { level: 2 })) {
            paragraphStyle = 'h2';
          } else if (activeEditor.isActive('heading', { level: 3 })) {
            paragraphStyle = 'h3';
          } else if (activeEditor.isActive('blockquote')) {
            paragraphStyle = 'blockquote';
          }
        }
      } catch (error) {
        // Fallback to normal if detection fails
        paragraphStyle = 'normal';
      }
      setCurrentParagraphStyle(paragraphStyle);

      // CRITICAL: Update alignment SYNCHRONOUSLY (like paragraph style)
      // This ensures toolbar buttons reflect correct alignment immediately
      let alignment = 'left';
      try {
        // Method 1: Try getAttributes (works for marks)
        const textAlignAttr = activeEditor.getAttributes('textAlign');
        if (textAlignAttr?.textAlign) {
          alignment = textAlignAttr.textAlign;
        } else {
          // Method 2: Check node attributes directly (more reliable for block-level alignment)
          const { state } = activeEditor;
          const { $from } = state.selection;

          // Traverse up to find block node with alignment
          for (let depth = $from.depth; depth > 0; depth--) {
            const node = $from.node(depth);
            if (node) {
              // Check if node has textAlign attribute
              if (node.attrs.textAlign) {
                alignment = node.attrs.textAlign;
                break;
              }
              // Check if it's a block node (paragraph, heading, etc.)
              if (node.type.name === 'paragraph' ||
                node.type.name === 'heading' ||
                node.type.name === 'blockquote') {
                // If no alignment attribute, default to left
                break;
              }
            }
          }
        }
      } catch (error) {
        alignment = 'left';
      }
      setCurrentAlignment(alignment);

      // Use requestAnimationFrame for other states that don't need immediate update
      requestAnimationFrame(() => {
        setIsBold(activeEditor.isActive('bold'));
        setIsItalic(activeEditor.isActive('italic'));
        setIsUnderline(activeEditor.isActive('underline'));

        setIsBulletList(activeEditor.isActive('bulletList'));
        setIsOrderedList(activeEditor.isActive('orderedList'));

        // Only check table state for main editor, not TextBox
        if (!editingTextBoxId) {
          setIsInTable(editor.isActive('table')); // Update table state reactively
        }
      });
    };

    // CRITICAL: Auto-maintain paragraph style when Enter is pressed
    // When user presses Enter in a heading/quote, new line should maintain that style
    let isConvertingStyle = false; // Flag to prevent infinite loops
    let lastConvertedPos = null; // Track last position we converted to prevent duplicate conversions

    const handleUpdate = ({ editor: editorInstance }) => {
      // Skip if we're already converting (prevent infinite loop)
      if (isConvertingStyle) {
        updateStates();
        return;
      }

      const { state } = editorInstance;
      const { $from } = state.selection;
      const currentPos = $from.pos;

      // Skip if we already converted this position
      if (lastConvertedPos === currentPos) {
        updateStates();
        return;
      }

      // Check if we're in an empty paragraph
      const currentNode = $from.node($from.depth);
      if (currentNode && currentNode.type.name === 'paragraph' && currentNode.textContent.trim() === '') {
        // Check if previous sibling is a heading or blockquote
        const parent = $from.node($from.depth - 1);
        if (parent) {
          const currentIndex = $from.index($from.depth);
          if (currentIndex > 0) {
            try {
              const prevNode = parent.child(currentIndex - 1);
              if (prevNode) {
                if (prevNode.type.name === 'heading') {
                  // Auto-convert empty paragraph to same heading level
                  const level = prevNode.attrs.level;
                  isConvertingStyle = true;
                  lastConvertedPos = currentPos;
                  // Use requestAnimationFrame to defer until after current update completes
                  requestAnimationFrame(() => {
                    editorInstance.chain().focus().setHeading({ level }).run();
                    isConvertingStyle = false;
                  });
                  updateStates();
                  return;
                } else if (prevNode.type.name === 'blockquote') {
                  // Auto-convert empty paragraph to blockquote
                  isConvertingStyle = true;
                  lastConvertedPos = currentPos;
                  requestAnimationFrame(() => {
                    editorInstance.chain().focus().toggleBlockquote().run();
                    isConvertingStyle = false;
                  });
                  updateStates();
                  return;
                }
              }
            } catch (e) {
              // Ignore errors
            }
          }
        }
      }

      // Reset lastConvertedPos if we moved to a different position
      if (lastConvertedPos !== currentPos && lastConvertedPos !== null) {
        lastConvertedPos = null;
      }

      // Call updateStates for normal updates
      updateStates();
    };

    // Listen to transaction updates for immediate state sync
    // CRITICAL: selectionUpdate must fire immediately for paragraph style detection
    // This ensures dropdown updates synchronously when cursor moves
    editor.on('selectionUpdate', updateStates);
    editor.on('transaction', updateStates);
    editor.on('update', handleUpdate); // Use handleUpdate to auto-convert styles
    editor.on('focus', updateStates);
    editor.on('blur', updateStates);

    // Also listen to TextBox editor if it exists
    if (activeTextBoxEditor) {
      activeTextBoxEditor.on('selectionUpdate', updateStates);
      activeTextBoxEditor.on('transaction', updateStates);
      activeTextBoxEditor.on('update', updateStates);
      activeTextBoxEditor.on('focus', updateStates);
      activeTextBoxEditor.on('blur', updateStates);
    }

    // Initial update
    updateStates();

    return () => {
      editor.off('selectionUpdate', updateStates);
      editor.off('transaction', updateStates);
      editor.off('update', handleUpdate);
      editor.off('focus', updateStates);
      editor.off('blur', updateStates);
      if (activeTextBoxEditor) {
        activeTextBoxEditor.off('selectionUpdate', updateStates);
        activeTextBoxEditor.off('transaction', updateStates);
        activeTextBoxEditor.off('update', updateStates);
        activeTextBoxEditor.off('focus', updateStates);
        activeTextBoxEditor.off('blur', updateStates);
      }
    };
  }, [editor, editingTextBoxId, activeTextBoxEditor]);

  // Sync activeTextBoxEditor when editingTextBoxId changes
  useEffect(() => {
    if (!editingTextBoxId) {
      setActiveTextBoxEditor(null);
    } else {
      // Try to get the editor from the ref map
      const editorInstance = textBoxEditorsRef.current.get(editingTextBoxId);
      if (editorInstance) {
        setActiveTextBoxEditor(editorInstance);
      }
    }
  }, [editingTextBoxId]);

  // Get current paragraph style
  // CRITICAL: Always check main editor unless actively editing TextBox
  const getCurrentParagraphStyle = () => {
    const activeEditor = getActiveEditor();
    if (!activeEditor || activeEditor.isDestroyed) return 'normal';

    try {
      // Check heading levels in order (most specific first)
      if (activeEditor.isActive('heading', { level: 1 })) return 'h1';
      if (activeEditor.isActive('heading', { level: 2 })) return 'h2';
      if (activeEditor.isActive('heading', { level: 3 })) return 'h3';
      if (activeEditor.isActive('blockquote')) return 'blockquote';
      return 'normal';
    } catch (error) {
      console.error('Error getting paragraph style:', error);
      return 'normal';
    }
  };

  // Get the active editor (main editor or TextBox editor)
  // CRITICAL: Always return main editor unless we're actively editing a TextBox AND have the editor instance
  const getActiveEditor = () => {
    // Only use TextBox editor if we're actively editing AND have a valid editor instance
    if (editingTextBoxId && activeTextBoxEditor && !activeTextBoxEditor.isDestroyed) {
      return activeTextBoxEditor;
    }
    // Always fall back to main editor - ensure it exists and is not destroyed
    if (!editor || editor.isDestroyed) {
      return null;
    }
    return editor;
  };

  // Helper function to apply block-level styles
  const applyBlockStyle = (activeEditor, style) => {
    switch (style) {
      case 'bold':
        activeEditor.chain().focus().toggleBold().run();
        requestAnimationFrame(() => {
          setIsBold(activeEditor.isActive('bold'));
        });
        break;
      case 'italic':
        activeEditor.chain().focus().toggleItalic().run();
        requestAnimationFrame(() => {
          setIsItalic(activeEditor.isActive('italic'));
        });
        break;
      case 'underline':
        activeEditor.chain().focus().toggleUnderline().run();
        requestAnimationFrame(() => {
          setIsUnderline(activeEditor.isActive('underline'));
        });
        break;
      case 'normal':
        // Use setParagraph to convert current block to paragraph
        activeEditor.chain().focus().setParagraph().run();
        break;
      case 'h1':
        // Set heading level 1 - this is a block-level change
        activeEditor.chain().focus().setHeading({ level: 1 }).run();
        break;
      case 'h2':
        // Set heading level 2 - this is a block-level change
        activeEditor.chain().focus().setHeading({ level: 2 }).run();
        break;
      case 'h3':
        // Set heading level 3 - this is a block-level change
        activeEditor.chain().focus().setHeading({ level: 3 }).run();
        break;
      case 'blockquote':
        activeEditor.chain().focus().toggleBlockquote().run();
        break;
      default:
        console.warn('Unknown style:', style);
    }

    // CRITICAL: Update paragraph style IMMEDIATELY after applying style change
    // Use double requestAnimationFrame to ensure TipTap has processed the transaction
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const activeEditor = getActiveEditor();
        if (activeEditor && !activeEditor.isDestroyed) {
          let paragraphStyle = 'normal';
          try {
            if (activeEditor.isActive('heading', { level: 1 })) {
              paragraphStyle = 'h1';
            } else if (activeEditor.isActive('heading', { level: 2 })) {
              paragraphStyle = 'h2';
            } else if (activeEditor.isActive('heading', { level: 3 })) {
              paragraphStyle = 'h3';
            } else if (activeEditor.isActive('blockquote')) {
              paragraphStyle = 'blockquote';
            }
          } catch (error) {
            paragraphStyle = 'normal';
          }
          setCurrentParagraphStyle(paragraphStyle);
        }
      });
    });
  };

  // Handle style changes
  const applyStyle = (style) => {
    // CRITICAL: For paragraph styles (normal, h1, h2, h3, blockquote), 
    // always use main editor unless actively editing a TextBox
    const activeEditor = getActiveEditor();
    if (!activeEditor || activeEditor.isDestroyed) {
      console.warn('Editor not available for style change');
      return;
    }

    // CRITICAL: For block-level styles (headings, paragraphs), ensure we're in a valid block
    const { state } = activeEditor;
    const { selection } = state;

    // For block-level styles (headings, paragraphs), ensure we're in a valid block
    if (['normal', 'h1', 'h2', 'h3', 'blockquote'].includes(style)) {
      // If document is empty, insert a paragraph first
      if (state.doc.content.size === 0) {
        activeEditor.commands.insertContent('<p></p>');
        // Wait for content to be inserted, then apply style
        setTimeout(() => {
          applyBlockStyle(activeEditor, style);
        }, 10);
        return;
      }

      // If selection is empty, select the current block
      if (selection.empty) {
        const { $anchor } = selection;
        const depth = $anchor.depth;
        let blockStart = $anchor.start(depth);
        let blockEnd = $anchor.end(depth);

        // If we're in a heading or paragraph, select the entire block
        const node = $anchor.node(depth);
        if (node && (node.type.name === 'paragraph' || node.type.name === 'heading')) {
          activeEditor.commands.setTextSelection({ from: blockStart, to: blockEnd });
        }
      }
    }

    // Focus the editor first
    activeEditor.commands.focus();
    // Apply the style
    applyBlockStyle(activeEditor, style);
  };

  // Font size handlers - Per-selection (WYSIWYG like MS Word)
  const increaseFontSize = () => {
    if (!editor) return;

    // Get current font size at cursor/selection
    const attrs = editor.getAttributes('textStyle');
    const currentPx = attrs.fontSize ? parseFloat(attrs.fontSize) : 16;
    const newPx = Math.min(currentPx + 2, 72); // Max 72px

    // Update state IMMEDIATELY for toolbar display
    setCurrentFontSize(newPx);

    // Apply to selection OR cursor (works for both!)
    editor.chain().focus().setFontSize(`${newPx}px`).run();
  };

  const decreaseFontSize = () => {
    if (!editor) return;

    // Get current font size at cursor/selection
    const attrs = editor.getAttributes('textStyle');
    const currentPx = attrs.fontSize ? parseFloat(attrs.fontSize) : 16;
    const newPx = Math.max(currentPx - 2, 8); // Min 8px

    // Update state IMMEDIATELY for toolbar display
    setCurrentFontSize(newPx);

    // Apply to selection OR cursor (works for both!)
    editor.chain().focus().setFontSize(`${newPx}px`).run();
  };


  // Image handling (absolute positioned images)
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      // Use window.Image to avoid conflict with TipTap Image extension
      const img = new window.Image();
      img.onload = () => {
        const aspectRatio = img.width / img.height;
        const defaultWidth = 300;
        const defaultHeight = defaultWidth / aspectRatio;

        const newImage = {
          id: Date.now().toString(),
          src: event.target?.result,
          x: 50,
          y: 50,
          width: defaultWidth,
          height: defaultHeight,
          aspectRatio,
          lockAspectRatio: true,
          rotation: 0, // Rotation in degrees

          // NEW: Wrap mode properties for text wrapping
          wrapMode: 'inFront',           // inline, square, tight, topBottom, behind, inFront
          floatDirection: 'none',        // left, right, none
          margins: {
            top: 10,
            right: 10,
            bottom: 10,
            left: 10
          },
        };

        setImages(prev => [...prev, newImage]);
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };


  const saveToUndoStack = useCallback((imageId, action) => {
    const image = images.find(img => img.id === imageId);
    if (image) {
      setUndoStack(prev => [...prev, { imageId, action, state: { ...image } }]);
    }
  }, [images]);

  const handleImageMouseDown = (imageId, e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedImageId(imageId);

    const image = images.find(img => img.id === imageId);
    if (!image) return;

    // Allow dragging for all modes
    // For absolute modes, update x/y directly
    // For wrapping modes, we'll still allow repositioning by updating x/y

    saveToUndoStack(imageId, 'move');

    // CRITICAL FIX: Get current DOM position, not stored position
    // This prevents the image from jumping when dragging starts
    const imageElement = e.currentTarget.closest('.image-container');
    if (!imageElement || !editorRef.current) return;

    const editorRect = editorRef.current.getBoundingClientRect();
    const imageRect = imageElement.getBoundingClientRect();

    // Calculate current position relative to editor
    const currentX = imageRect.left - editorRect.left;
    const currentY = imageRect.top - editorRect.top;

    // Calculate offset from mouse click to image top-left corner
    const offsetX = e.clientX - imageRect.left;
    const offsetY = e.clientY - imageRect.top;

    const handleMouseMove = (moveEvent) => {
      if (!editorRef.current) return;
      const editorRect = editorRef.current.getBoundingClientRect();

      // Calculate new position based on mouse position minus offset
      const newX = moveEvent.clientX - editorRect.left - offsetX;
      const newY = moveEvent.clientY - editorRect.top - offsetY;

      // Only constrain top/left to 0. Allow infinite expansion to right/bottom.
      // The container's overflow: auto will handle scrollbars.
      const constrainedX = Math.max(0, newX);
      const constrainedY = Math.max(0, newY);

      setImages(prev => prev.map(img =>
        img.id === imageId ? { ...img, x: constrainedX, y: constrainedY } : img
      ));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleResizeMouseDown = (imageId, e, direction = 'se') => {
    e.preventDefault();
    e.stopPropagation();

    const image = images.find(img => img.id === imageId);
    if (!image) return;

    saveToUndoStack(imageId, 'resize');

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = image.width;
    const startHeight = image.height;
    const startPosX = image.x;
    const startPosY = image.y;
    // Calculate aspect ratio from CURRENT dimensions to support previous stretching
    const aspectRatio = startWidth / startHeight;

    const handleMouseMove = (moveEvent) => {
      if (!editorRef.current) return;
      const editorRect = editorRef.current.getBoundingClientRect();

      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newX = startPosX;
      let newY = startPosY;

      // Handle different resize directions
      switch (direction) {
        case 'se': // Bottom-right corner: Maintain ratio if locked
          newWidth = Math.max(50, startWidth + deltaX);
          newHeight = image.lockAspectRatio ? newWidth / aspectRatio : Math.max(50, startHeight + deltaY);
          break;

        case 'sw': // Bottom-left corner: Maintain ratio if locked
          newWidth = Math.max(50, startWidth - deltaX);
          newHeight = image.lockAspectRatio ? newWidth / aspectRatio : Math.max(50, startHeight + deltaY);
          newX = startPosX + (startWidth - newWidth);
          break;

        case 'ne': // Top-right corner: Maintain ratio if locked
          newWidth = Math.max(50, startWidth + deltaX);
          newHeight = image.lockAspectRatio ? newWidth / aspectRatio : Math.max(50, startHeight - deltaY);
          newY = startPosY + (startHeight - newHeight);
          break;

        case 'nw': // Top-left corner: Maintain ratio if locked
          newWidth = Math.max(50, startWidth - deltaX);
          newHeight = image.lockAspectRatio ? newWidth / aspectRatio : Math.max(50, startHeight - deltaY);
          newX = startPosX + (startWidth - newWidth);
          newY = startPosY + (startHeight - newHeight);
          break;

        case 'e': // Right side: STRETCH vertically enabled (ignore aspect ratio)
          newWidth = Math.max(50, startWidth + deltaX);
          break;

        case 'w': // Left side: STRETCH vertically enabled (ignore aspect ratio)
          newWidth = Math.max(50, startWidth - deltaX);
          newX = startPosX + (startWidth - newWidth);
          break;

        case 's': // Bottom side: STRETCH horizontally enabled (ignore aspect ratio)
          newHeight = Math.max(50, startHeight + deltaY);
          break;

        case 'n': // Top side: STRETCH horizontally enabled (ignore aspect ratio)
          newHeight = Math.max(50, startHeight - deltaY);
          newY = startPosY + (startHeight - newHeight);
          break;
      }

      // CRITICAL: Constrain to editor bounds (not arbitrary 5000px)
      const maxWidth = editorRect.width - 40; // 40px margin
      const maxHeight = editorRect.height - 100;

      newWidth = Math.max(50, Math.min(newWidth, maxWidth));
      newHeight = Math.max(50, Math.min(newHeight, maxHeight));

      // Constrain position to keep image fully within editor
      newX = Math.max(0, Math.min(newX, editorRect.width - newWidth));
      newY = Math.max(0, Math.min(newY, editorRect.height - newHeight));

      setImages(prev => prev.map(img =>
        img.id === imageId ? { ...img, width: newWidth, height: newHeight, x: newX, y: newY } : img
      ));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Handle rotation
  const handleRotationMouseDown = (imageId, e) => {
    e.preventDefault();
    e.stopPropagation();

    const image = images.find(img => img.id === imageId);
    if (!image) return;

    saveToUndoStack(imageId, 'rotate');

    const imageElement = e.currentTarget.closest('.image-container');
    if (!imageElement) return;

    const imageRect = imageElement.getBoundingClientRect();
    const centerX = imageRect.left + imageRect.width / 2;
    const centerY = imageRect.top + imageRect.height / 2;

    const handleMouseMove = (moveEvent) => {
      // Calculate angle between center and mouse position
      const deltaX = moveEvent.clientX - centerX;
      const deltaY = moveEvent.clientY - centerY;
      const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI);

      // Normalize angle to 0-360 range
      const rotation = (angle + 90 + 360) % 360;

      setImages(prev => prev.map(img =>
        img.id === imageId ? { ...img, rotation } : img
      ));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleImageDelete = () => {
    if (!selectedImageId) return;
    const image = images.find(img => img.id === selectedImageId);
    if (image) {
      saveToUndoStack(selectedImageId, 'delete');
      setImages(prev => prev.filter(img => img.id !== selectedImageId));
      setSelectedImageId(null);
    }
  };

  // NEW: Handle image property updates from ImageLayoutToolbar
  const handleImageUpdate = (updatedImage) => {
    setImages(prev => prev.map(img =>
      img.id === updatedImage.id ? updatedImage : img
    ));
  };

  // NEW: Convert TipTap image to absolute image (for behind/inFront modes)
  const handleConvertToAbsolute = (imageData) => {
    console.log('�� Converting TipTap image to absolute:', imageData);

    const newAbsoluteImage = {
      id: Date.now().toString(),
      src: imageData.src,
      x: 100, // Default position
      y: 100,
      width: parseInt(imageData.width) || 300,
      height: parseInt(imageData.height) || 200,
      aspectRatio: (parseInt(imageData.width) || 300) / (parseInt(imageData.height) || 200),
      lockAspectRatio: true,
      rotation: 0,
      wrapMode: imageData.wrapMode || 'inFront',
      floatDirection: 'none',
      margins: { top: 10, right: 10, bottom: 10, left: 10 }
    };

    setImages(prev => [...prev, newAbsoluteImage]);
    setSelectedImageId(newAbsoluteImage.id);

    console.log('✅ Absolute image created:', newAbsoluteImage.id);
    return newAbsoluteImage.id;
  };

  const restoreImageFromUndo = useCallback(() => {
    if (undoStack.length === 0) return;

    const lastAction = undoStack[undoStack.length - 1];
    const { imageId, action, state } = lastAction;

    if (action === 'delete') {
      setImages(prev => [...prev, state]);
      setSelectedImageId(imageId);
    } else {
      setImages(prev => prev.map(img =>
        img.id === imageId ? state : img
      ));
      setSelectedImageId(imageId);
    }

    setUndoStack(prev => prev.slice(0, -1));
  }, [undoStack]);

  // Alignment handler
  const handleAlignment = (alignment) => {
    const activeEditor = getActiveEditor();
    if (!activeEditor) return;
    // Set alignment and immediately update state for responsive UI
    activeEditor.chain().focus().setTextAlign(alignment).run();
    // Immediately update the alignment state so button reflects correct selection
    setCurrentAlignment(alignment);
  };

  // Link handlers
  const handleLinkClick = () => {
    const activeEditor = getActiveEditor();
    if (!activeEditor) return;

    const { from, to } = activeEditor.state.selection;
    const linkMark = activeEditor.getAttributes('link');

    if (linkMark.href) {
      setExistingLink({
        href: linkMark.href,
        text: activeEditor.state.doc.textBetween(from, to),
        target: linkMark.target || '_self',
      });
    } else {
      setExistingLink(null);
    }

    setLinkDialogOpen(true);
  };

  const handleLinkInsert = ({ url, text, target }) => {
    const activeEditor = getActiveEditor();
    if (!activeEditor) return;

    const { from, to } = activeEditor.state.selection;

    if (existingLink) {
      activeEditor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: url, target })
        .run();
    } else {
      const selectedText = activeEditor.state.doc.textBetween(from, to);
      if (selectedText) {
        activeEditor.chain().focus().setLink({ href: url, target }).run();
      } else {
        activeEditor
          .chain()
          .focus()
          .insertContent(`<a href="${url}" target="${target}">${text || url}</a>`)
          .run();
      }
    }

    setLinkDialogOpen(false);
    setExistingLink(null);
  };

  const handleLinkRemove = () => {
    const activeEditor = getActiveEditor();
    if (!activeEditor) return;
    activeEditor.chain().focus().unsetLink().run();
    setLinkDialogOpen(false);
    setExistingLink(null);
  };

  // Table handlers
  const handleTableClick = () => {
    setTableDialogOpen(true);
  };

  const handleTableInsert = ({ rows, cols }) => {
    if (!editor) return;
    editor.chain().focus().insertTable({ rows, cols, withHeaderRow: false }).run();
    setTableDialogOpen(false);
  };

  // isInTable is now a state variable updated in useEffect above

  // Get current table info
  const getCurrentTableInfo = () => {
    if (!editor || !editor.isActive('table')) return null;

    const { state } = editor;
    const { selection } = state;
    const { $anchor } = selection;

    let tablePos = null;
    let tableNode = null;

    for (let depth = $anchor.depth; depth > 0; depth--) {
      const node = $anchor.node(depth);
      if (node.type.name === 'table') {
        tableNode = node;
        tablePos = $anchor.before(depth);
        break;
      }
    }

    return { tableNode, tablePos };
  };

  // Delete entire table
  const handleDeleteTable = () => {
    if (!editor) return;
    if (!editor.isActive('table')) return;

    editor.chain().focus().deleteTable().run();
    setSelectedTablePos(null);
  };

  // FIXED: Table operations using proper TipTap commands
  const handleAddTableRow = () => {
    if (!editor) return;

    if (editor.can().addRowAfter()) {
      editor.chain().focus().addRowAfter().run();
    }
  };

  const handleRemoveTableRow = () => {
    if (!editor) return;

    if (!editor.isActive('table')) return;

    // Check if table is 1x1 - if so, delete entire table
    const { state } = editor;
    const { selection } = state;
    const { $anchor } = selection;

    // Find table node to check dimensions
    let tableNode = null;
    let rowNode = null;

    for (let depth = $anchor.depth; depth > 0; depth--) {
      const node = $anchor.node(depth);
      if (node.type.name === 'table') {
        tableNode = node;
      }
      if (node.type.name === 'tableRow') {
        rowNode = node;
      }
    }

    // If 1x1 table, delete entire table
    if (tableNode && rowNode && tableNode.childCount === 1 && rowNode.childCount === 1) {
      editor.chain().focus().deleteTable().run();
      return;
    }

    // Otherwise, delete the row
    if (editor.can().deleteRow()) {
      editor.chain().focus().deleteRow().run();
    }
  };

  const handleAddTableColumn = () => {
    if (!editor) return;

    if (editor.can().addColumnAfter()) {
      editor.chain().focus().addColumnAfter().run();
    }
  };

  // CRITICAL FIX: Column removal that actually works
  const handleRemoveTableColumn = () => {
    if (!editor) return;

    if (!editor.isActive('table')) return;

    // Check if table is 1x1 - if so, delete entire table
    const { state } = editor;
    const { selection } = state;
    const { $anchor } = selection;

    // Find table node to check dimensions
    let tableNode = null;
    let rowNode = null;

    for (let depth = $anchor.depth; depth > 0; depth--) {
      const node = $anchor.node(depth);
      if (node.type.name === 'table') {
        tableNode = node;
      }
      if (node.type.name === 'tableRow') {
        rowNode = node;
      }
    }

    // If 1x1 table, delete entire table
    if (tableNode && rowNode && tableNode.childCount === 1 && rowNode.childCount === 1) {
      editor.chain().focus().deleteTable().run();
      setSelectedTablePos(null);
      return;
    }

    // Otherwise, delete the column
    if (editor.can().deleteColumn()) {
      editor.chain().focus().deleteColumn().run();
    }
  };

  // Merge selected cells
  const handleMergeCells = () => {
    if (!editor) return;
    if (!editor.isActive('table')) return;

    // Check if entire table is selected (via table-selected class) - don't merge in that case
    const editorElement = editorRef.current?.querySelector('.ProseMirror');
    if (editorElement) {
      const selectedTable = editorElement.querySelector('table.table-selected');
      if (selectedTable && selectedTablePos !== null) {
        // Table is selected, check if we have cell selection
        const { state } = editor;
        const { selection } = state;

        // If selection is empty or covers entire table, don't merge
        if (selection.empty) {
          return;
        }
      }
    }

    // Use TipTap's mergeCells command (works with cell selection)
    if (editor.can().mergeCells()) {
      editor.chain().focus().mergeCells().run();
    }
  };

  // Merge and center cells
  const handleMergeAndCenter = () => {
    if (!editor) return;
    if (!editor.isActive('table')) return;

    // First merge cells
    handleMergeCells();

    // Then center align the merged cell
    setTimeout(() => {
      if (editor && editor.isActive('table')) {
        editor.chain().focus().setCellAttribute('textAlign', 'center').run();
      }
    }, 50);
  };

  // List handlers - simple toggle for bullet and numbered lists
  const handleListClick = (listType) => {
    const activeEditor = getActiveEditor();
    if (!activeEditor) {
      console.error('Editor not initialized');
      return;
    }

    try {
      if (listType === 'unordered') {
        // Toggle bullet list - converts selected paragraphs to list items
        activeEditor.chain().focus().toggleBulletList().run();
      } else if (listType === 'ordered') {
        // Toggle ordered list - converts selected paragraphs to list items
        activeEditor.chain().focus().toggleOrderedList().run();
      }
    } catch (error) {
      console.error('Error toggling list:', error);
    }
  };

  // Text Box handlers
  // IMPROVED: Better state cleanup when starting TextBox creation
  const handleTextBoxButtonClick = () => {
    setIsCreatingTextBox(true);
    setSelectedImageId(null); // Deselect any selected image
    setSelectedTextBoxId(null); // Deselect any selected text box
    setEditingTextBoxId(null); // Exit edit mode
    setSelectedTablePos(null); // Deselect any selected table
  };

  const handleTextBoxUpdate = (id, updates) => {
    setTextBoxes(prev => prev.map(tb =>
      tb.id === id ? { ...tb, ...updates } : tb
    ));
  };

  // IMPROVED: Better state cleanup - ensure mutual exclusivity
  const handleTextBoxSelect = (id) => {
    setSelectedTextBoxId(id);
    setEditingTextBoxId(null);
    setSelectedImageId(null); // Clear image selection
    setSelectedTablePos(null); // Clear table selection
    setIsCreatingTextBox(false); // Exit creation mode if active
  };

  // IMPROVED: Better state cleanup when entering edit mode
  const handleTextBoxStartEdit = (id) => {
    setEditingTextBoxId(id);
    setSelectedTextBoxId(id);
    setSelectedImageId(null); // Clear image selection
    setSelectedTablePos(null); // Clear table selection
  };

  // Handle TextBox editor instance registration
  const handleTextBoxEditorReady = useCallback((id, editorInstance) => {
    if (editorInstance) {
      // Store the editor instance
      textBoxEditorsRef.current.set(id, editorInstance);
      // Set as active if this TextBox is currently being edited
      if (editingTextBoxId === id) {
        setActiveTextBoxEditor(editorInstance);
      }
    } else {
      // Editor was destroyed, remove from map
      textBoxEditorsRef.current.delete(id);
      // Clear if it was the active one
      if (editingTextBoxId === id) {
        setActiveTextBoxEditor(null);
      }
    }
  }, [editingTextBoxId]);

  // FIXED: Wrap in useCallback to prevent stale closures in keyboard handler
  const handleTextBoxDelete = useCallback(() => {
    if (!selectedTextBoxId) return;
    // Remove editor from ref map
    textBoxEditorsRef.current.delete(selectedTextBoxId);
    setTextBoxes(prev => prev.filter(tb => tb.id !== selectedTextBoxId));
    setSelectedTextBoxId(null);
    setEditingTextBoxId(null);
    setActiveTextBoxEditor(null);
  }, [selectedTextBoxId]);

  const handleTextBoxBorderColorChange = (color) => {
    if (!selectedTextBoxId) return;
    handleTextBoxUpdate(selectedTextBoxId, { borderColor: color });
  };

  const handleTextBoxBackgroundColorChange = (color) => {
    if (!selectedTextBoxId) return;
    handleTextBoxUpdate(selectedTextBoxId, { backgroundColor: color });
  };

  const handleTextBoxBorderToggle = (showBorder) => {
    if (!selectedTextBoxId) return;
    handleTextBoxUpdate(selectedTextBoxId, { showBorder });
  };

  // Helper function to build article URL from article number
  const buildArticleUrl = (articleNumber) => {
    return `https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article=${articleNumber}`;
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (!editor) return;

    const handleKeyDown = (e) => {
      // Handle Enter key for article link pattern conversion
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        const { state } = editor;
        const { selection } = state;
        const { $from } = selection;

        // Get text before cursor in current block (up to 100 characters to check)
        const blockStart = $from.start($from.depth);
        const checkLength = Math.min(100, $from.pos - blockStart);
        const textBeforeCursor = state.doc.textBetween(
          $from.pos - checkLength,
          $from.pos,
          ''
        );

        // Check for pattern: #=OpenArticle=#/NUMBER (must be at end of text)
        const articlePattern = /#=OpenArticle=#\/(\d+)$/;
        const match = textBeforeCursor.match(articlePattern);

        if (match) {
          e.preventDefault();
          const articleNumber = match[1];
          const articleUrl = buildArticleUrl(articleNumber);
          const linkText = `Article ${articleNumber}`;

          // Calculate positions - pattern ends at cursor position
          const patternStart = $from.pos - match[0].length;
          const patternEnd = $from.pos;

          // Replace pattern with link
          editor.chain()
            .focus()
            .setTextSelection({ from: patternStart, to: patternEnd })
            .insertContent(`<a href="${articleUrl}" target="_blank">${linkText}</a> `)
            .run();

          return;
        }
      }

      // ESC key - cancel text box creation
      if (e.key === 'Escape' && isCreatingTextBox) {
        e.preventDefault();
        setIsCreatingTextBox(false);
        setTextBoxPreview(null);
        return;
      }

      // Delete selected text box
      if ((e.key === 'Backspace' || e.key === 'Delete') && selectedTextBoxId && !editingTextBoxId) {
        e.preventDefault();
        handleTextBoxDelete();
        return;
      }

      // Delete selected image
      if ((e.key === 'Backspace' || e.key === 'Delete') && selectedImageId) {
        e.preventDefault();
        handleImageDelete();
        return;
      }

      // Delete selected table (only if not editing a cell)
      if ((e.key === 'Backspace' || e.key === 'Delete') && selectedTablePos !== null) {
        const { state } = editor;
        const { selection } = state;

        // CRITICAL FIX: If there's a text selection within a cell, let TipTap handle it
        // This prevents deleting the entire table when user selects text in a cell
        if (!selection.empty) {
          // User has selected text (e.g., selected text in a cell to delete)
          // Don't intercept - let TipTap's default behavior delete the selected text
          return;
        }

        // No text selection - check if we should delete the table
        // This handles: clicking table border to select it, then pressing Delete/Backspace
        const $anchor = selection.$anchor;
        let inCell = false;

        // Check if cursor is inside a table cell
        for (let depth = $anchor.depth; depth > 0; depth--) {
          const node = $anchor.node(depth);
          if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
            inCell = true;
            // If cell has content and cursor is just positioned (not selecting), don't delete table
            if (node.textContent.trim()) {
              return;
            }
          }
        }

        // Delete table only if:
        // 1. Cursor is in an empty cell, OR
        // 2. Table is selected (not just cursor in cell)
        if ((inCell && !$anchor.nodeBefore && !$anchor.nodeAfter) || !inCell) {
          e.preventDefault();
          handleDeleteTable();
          return;
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        if (undoStack.length > 0 && selectedImageId) {
          e.preventDefault();
          restoreImageFromUndo();
        }
      }

      // Table movement: Allow moving table up/down in document flow
      if (editor.isActive('table')) {
        // Alt+ArrowUp: Move table up (before previous block)
        if (e.altKey && e.key === 'ArrowUp' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          const { state } = editor;
          const { selection } = state;
          const { $anchor } = selection;

          // Find table position
          let tablePos = null;
          for (let depth = $anchor.depth; depth > 0; depth--) {
            if ($anchor.node(depth).type.name === 'table') {
              tablePos = $anchor.before(depth);
              break;
            }
          }

          if (tablePos !== null && tablePos > 0) {
            const tr = state.tr;
            const table = tr.doc.nodeAt(tablePos);
            if (table) {
              // Find previous block
              const prevPos = tablePos - 1;
              if (prevPos >= 0) {
                const $prevPos = tr.doc.resolve(prevPos);
                const prevNode = $prevPos.nodeBefore;
                if (prevNode) {
                  // Move table before previous node
                  const newPos = $prevPos.before($prevPos.depth);
                  tr.delete(tablePos, tablePos + table.nodeSize);
                  tr.insert(newPos, table);
                  editor.view.dispatch(tr);
                }
              }
            }
          }
        }

        // Alt+ArrowDown: Move table down (after next block)
        if (e.altKey && e.key === 'ArrowDown' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          const { state } = editor;
          const { selection } = state;
          const { $anchor } = selection;

          // Find table position
          let tablePos = null;
          for (let depth = $anchor.depth; depth > 0; depth--) {
            if ($anchor.node(depth).type.name === 'table') {
              tablePos = $anchor.before(depth);
              break;
            }
          }

          if (tablePos !== null) {
            const tr = state.tr;
            const table = tr.doc.nodeAt(tablePos);
            if (table) {
              const tableEnd = tablePos + table.nodeSize;
              if (tableEnd < tr.doc.content.size) {
                // Find next block
                const $nextPos = tr.doc.resolve(tableEnd);
                const nextNode = $nextPos.nodeAfter;
                if (nextNode) {
                  // Move table after next node
                  const newPos = $nextPos.after($nextPos.depth);
                  tr.delete(tablePos, tableEnd);
                  tr.insert(newPos, table);
                  editor.view.dispatch(tr);
                }
              }
            }
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageId, selectedTablePos, undoStack, restoreImageFromUndo, editor, handleDeleteTable, isCreatingTextBox, selectedTextBoxId, editingTextBoxId, handleTextBoxDelete]);

  // Canvas mouse handlers for text box creation
  useEffect(() => {
    if (!isCreatingTextBox || !editorRef.current) return;

    const editorElement = editorRef.current;
    let startX = 0;
    let startY = 0;
    let isDrawing = false;

    const handleCanvasMouseDown = (e) => {
      // Only handle if clicking on the editor content area, not on other elements
      if (e.target.closest('.textbox-container') ||
        e.target.closest('.image-container') ||
        e.target.closest('table')) {
        return;
      }

      const rect = editorElement.getBoundingClientRect();
      startX = e.clientX - rect.left;
      startY = e.clientY - rect.top;
      isDrawing = true;

      // Prevent text selection while drawing
      e.preventDefault();
    };

    const handleCanvasMouseMove = (e) => {
      if (!isDrawing) return;

      const rect = editorElement.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;

      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const width = Math.abs(currentX - startX);
      const height = Math.abs(currentY - startY);

      setTextBoxPreview({ x, y, width, height });
    };

    const handleCanvasMouseUp = (e) => {
      if (!isDrawing) return;
      isDrawing = false;

      const rect = editorElement.getBoundingClientRect();
      const currentX = e.clientX - rect.left;
      const currentY = e.clientY - rect.top;

      const x = Math.min(startX, currentX);
      const y = Math.min(startY, currentY);
      const width = Math.abs(currentX - startX);
      const height = Math.abs(currentY - startY);

      // Only create text box if it has minimum size
      if (width > 50 && height > 40) {
        const newTextBox = {
          id: Date.now().toString(),
          x,
          y,
          width,
          height,
          borderColor: '#000000',
          backgroundColor: '#ffffff',
          showBorder: true,
          content: '<p></p>',
        };

        setTextBoxes(prev => [...prev, newTextBox]);
        setSelectedTextBoxId(newTextBox.id);
        setEditingTextBoxId(newTextBox.id); // Start in edit mode
      }

      // Exit creation mode
      setIsCreatingTextBox(false);
      setTextBoxPreview(null);
    };

    editorElement.addEventListener('mousedown', handleCanvasMouseDown);
    document.addEventListener('mousemove', handleCanvasMouseMove);
    document.addEventListener('mouseup', handleCanvasMouseUp);

    return () => {
      editorElement.removeEventListener('mousedown', handleCanvasMouseDown);
      document.removeEventListener('mousemove', handleCanvasMouseMove);
      document.removeEventListener('mouseup', handleCanvasMouseUp);
    };
  }, [isCreatingTextBox]);

  const editorRef = useRef(null);
  const fontSizeInPx = fontSize * 37.8;

  // FIXED: Placeholder visibility - check if editor has actual content
  const [showPlaceholder, setShowPlaceholder] = useState(true);

  // Update placeholder visibility based on editor content
  useEffect(() => {
    if (!editor) return;

    const updatePlaceholder = () => {
      // Check if editor is truly empty (no text, no blocks with content)
      const isEmpty = editor.isEmpty ||
        (!editor.getText().trim() &&
          (!editor.getHTML() || editor.getHTML() === '<p></p>' || editor.getHTML() === '<p><br></p>'));
      setShowPlaceholder(isEmpty);
    };

    // Update on content changes
    editor.on('update', updatePlaceholder);
    editor.on('selectionUpdate', updatePlaceholder);

    // Initial check
    updatePlaceholder();

    return () => {
      editor.off('update', updatePlaceholder);
      editor.off('selectionUpdate', updatePlaceholder);
    };
  }, [editor]);

  // Enforce table boundary constraints and handle table selection/dragging
  useEffect(() => {
    if (!editor || !editorRef.current) return;

    const editorElement = editorRef.current.querySelector('.ProseMirror');
    if (!editorElement) return;

    const enforceTableBounds = () => {
      const editorContainer = editorRef.current;
      if (!editorContainer) return;

      const editorWidth = editorContainer.offsetWidth - 80; // Account for padding
      const tables = editorElement.querySelectorAll('table');

      tables.forEach((table) => {
        const tableWidth = table.offsetWidth;
        if (tableWidth > editorWidth) {
          // Clamp table width to editor width
          table.style.width = `${editorWidth}px`;
          table.style.maxWidth = `${editorWidth}px`;
        }

        // Ensure table doesn't overflow horizontally
        const tableRect = table.getBoundingClientRect();
        const containerRect = editorContainer.getBoundingClientRect();

        if (tableRect.left < containerRect.left + 40) {
          table.style.marginLeft = '0';
        }
        if (tableRect.right > containerRect.right - 40) {
          const overflow = tableRect.right - (containerRect.right - 40);
          const currentMargin = parseInt(table.style.marginLeft) || 0;
          table.style.marginLeft = `${Math.max(0, currentMargin - overflow)}px`;
        }
      });
    };

    // Handle table selection
    const handleTableClick = (e) => {
      const target = e.target.closest('table');
      if (!target) {
        // Deselect all tables
        editorElement.querySelectorAll('table.table-selected').forEach(t => {
          t.classList.remove('table-selected');
        });
        setSelectedTablePos(null);
        return;
      }

      // Find table position in editor
      const { state, view } = editor;
      const pos = view.posAtCoords({ left: e.clientX, top: e.clientY });

      if (pos) {
        const $pos = state.doc.resolve(pos.pos);
        let tablePos = null;

        for (let depth = $pos.depth; depth > 0; depth--) {
          const node = $pos.node(depth);
          if (node.type.name === 'table') {
            tablePos = $pos.before(depth);
            break;
          }
        }

        if (tablePos !== null) {
          // Deselect other tables
          editorElement.querySelectorAll('table.table-selected').forEach(t => {
            t.classList.remove('table-selected');
          });

          setSelectedTablePos(tablePos);
          target.classList.add('table-selected');
        }
      }
    };

    // Handle table drag to move position
    let dragStartPos = null;
    let dragStartTablePos = null;
    let isDragging = false;
    let dragTable = null;

    const handleTableMouseDown = (e) => {
      const target = e.target.closest('table');
      if (!target || !target.classList.contains('table-selected')) return;

      // Only start drag on table header (th) or first row
      const isHeaderClick = e.target.tagName === 'TH' || e.target.closest('th') !== null;
      const isFirstRow = target.querySelector('tr:first-child')?.contains(e.target);

      if (!isHeaderClick && !isFirstRow) {
        return; // Only allow drag from header or first row
      }

      e.preventDefault();
      e.stopPropagation();
      isDragging = true;
      dragTable = target;
      dragStartPos = { x: e.clientX, y: e.clientY };

      const { state, view } = editor;
      const pos = view.posAtCoords({ left: e.clientX, top: e.clientY });
      if (pos) {
        const $pos = state.doc.resolve(pos.pos);
        for (let depth = $pos.depth; depth > 0; depth--) {
          const node = $pos.node(depth);
          if (node.type.name === 'table') {
            dragStartTablePos = $pos.before(depth);
            break;
          }
        }
      }

      target.style.cursor = 'grabbing';
      target.style.opacity = '0.7';
    };

    const handleMouseMove = (e) => {
      if (!isDragging || dragStartTablePos === null || !dragTable) return;

      // Visual feedback
      const deltaY = e.clientY - dragStartPos.y;
      if (Math.abs(deltaY) > 5) {
        dragTable.style.transform = `translateY(${deltaY}px)`;
      }
    };

    const handleMouseUp = (e) => {
      if (!isDragging || dragStartTablePos === null) {
        isDragging = false;
        return;
      }

      const deltaY = e.clientY - dragStartPos.y;

      // Only move if significant movement
      if (Math.abs(deltaY) > 30) {
        const { state, view } = editor;
        const tr = state.tr;
        const table = tr.doc.nodeAt(dragStartTablePos);

        if (table) {
          const tableEnd = dragStartTablePos + table.nodeSize;
          const direction = deltaY > 0 ? 1 : -1;

          // Move table up/down in document
          if (direction > 0 && tableEnd < tr.doc.content.size) {
            // Move down - find next block and insert after it
            const $nextPos = tr.doc.resolve(tableEnd);
            let insertPos = tableEnd;

            // Find next paragraph or block
            for (let i = tableEnd; i < tr.doc.content.size; i++) {
              const $pos = tr.doc.resolve(i);
              const node = $pos.nodeAfter;
              if (node && (node.type.name === 'paragraph' || node.type.name === 'heading')) {
                insertPos = $pos.after($pos.depth);
                break;
              }
            }

            if (insertPos > tableEnd) {
              tr.delete(dragStartTablePos, tableEnd);
              tr.insert(insertPos, table);
              view.dispatch(tr);
              setSelectedTablePos(insertPos - table.nodeSize);
            }
          } else if (direction < 0 && dragStartTablePos > 0) {
            // Move up - find previous block and insert before it
            const $prevPos = tr.doc.resolve(dragStartTablePos - 1);
            const prevNode = $prevPos.nodeBefore;

            if (prevNode) {
              const insertPos = $prevPos.before($prevPos.depth);
              tr.delete(dragStartTablePos, tableEnd);
              tr.insert(insertPos, table);
              view.dispatch(tr);
              setSelectedTablePos(insertPos);
            }
          }
        }
      }

      // Reset drag state
      if (dragTable) {
        dragTable.style.cursor = '';
        dragTable.style.opacity = '';
        dragTable.style.transform = '';
      }
      isDragging = false;
      dragStartPos = null;
      dragStartTablePos = null;
      dragTable = null;
    };

    editorElement.addEventListener('click', handleTableClick);
    editorElement.addEventListener('mousedown', handleTableMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    // Check after updates and resize
    const checkBounds = () => {
      setTimeout(enforceTableBounds, 0);
    };

    if (editor) {
      editor.on('update', checkBounds);
      editor.on('selectionUpdate', checkBounds);
    }

    window.addEventListener('resize', checkBounds);

    // Initial check
    checkBounds();

    return () => {
      editorElement.removeEventListener('click', handleTableClick);
      editorElement.removeEventListener('mousedown', handleTableMouseDown);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      if (editor) {
        editor.off('update', checkBounds);
        editor.off('selectionUpdate', checkBounds);
      }
      window.removeEventListener('resize', checkBounds);
    };
  }, [editor, selectedTablePos]);


  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <EditorToolbar
            isBold={isBold}
            isItalic={isItalic}
            isUnderline={isUnderline}
            fontSize={currentFontSize / 37.8} // Convert px to cm
            onStyleChange={applyStyle}
            onIncreaseFontSize={increaseFontSize}
            onDecreaseFontSize={decreaseFontSize}
            onImageUpload={() => fileInputRef.current?.click()}
            onAlignmentChange={handleAlignment}
            currentAlignment={currentAlignment}
            onLinkClick={handleLinkClick}
            onTableClick={handleTableClick}
            onListClick={handleListClick}
            selectedImageId={selectedImageId}
            currentParagraphStyle={currentParagraphStyle}
            onParagraphStyleChange={applyStyle}
            isBulletList={isBulletList}
            isOrderedList={isOrderedList}
            onTextBoxClick={handleTextBoxButtonClick}
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {selectedImageId && (
            <div className="bg-white border-b border-gray-200 px-3 sm:px-4 lg:px-6 py-2 sm:py-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 text-xs text-gray-600 bg-blue-50 px-2 py-1 rounded border border-blue-200">
                  <Move size={14} />
                  <span className="hidden sm:inline">Drag to move</span>
                </div>
                <button
                  onClick={handleImageDelete}
                  className="px-2 sm:px-3 py-1.5 hover:bg-red-100 rounded transition-colors text-red-600 border border-red-300 text-xs sm:text-sm font-medium flex items-center gap-1"
                  title="Delete image"
                >
                  <Trash2 size={16} />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              </div>
            </div>
          )}

          {isInTable && !selectedImageId && (
            <TableControls
              onAddRow={handleAddTableRow}
              onRemoveRow={handleRemoveTableRow}
              onAddColumn={handleAddTableColumn}
              onRemoveColumn={handleRemoveTableColumn}
              onDeleteTable={handleDeleteTable}
              onMergeCells={handleMergeCells}
              onMergeAndCenter={handleMergeAndCenter}
            />
          )}

          {selectedTextBoxId && !selectedImageId && !isInTable && (
            <TextBoxControls
              borderColor={textBoxes.find(tb => tb.id === selectedTextBoxId)?.borderColor || '#000000'}
              backgroundColor={textBoxes.find(tb => tb.id === selectedTextBoxId)?.backgroundColor || '#ffffff'}
              showBorder={textBoxes.find(tb => tb.id === selectedTextBoxId)?.showBorder ?? true}
              onBorderColorChange={handleTextBoxBorderColorChange}
              onBackgroundColorChange={handleTextBoxBackgroundColorChange}
              onBorderToggle={handleTextBoxBorderToggle}
              onDelete={handleTextBoxDelete}
            />
          )}

          <LinkDialog
            isOpen={linkDialogOpen}
            onClose={() => {
              setLinkDialogOpen(false);
              setExistingLink(null);
            }}
            onInsert={handleLinkInsert}
            onRemove={handleLinkRemove}
            existingLink={existingLink}
          />

          <TableDialog
            isOpen={tableDialogOpen}
            onClose={() => setTableDialogOpen(false)}
            onInsert={handleTableInsert}
          />


          <div className="relative bg-white" style={{ minHeight: '600px' }}>
            {showPlaceholder && (
              <div
                className="absolute text-gray-400 pointer-events-none select-none"
                style={{
                  fontSize: `${fontSizeInPx}px`,
                  top: '40px',
                  left: '40px',
                  zIndex: 0,
                }}
              >
                Start typing here...
              </div>
            )}

            <div
              ref={editorRef}
              className="relative"
              style={{
                fontSize: `${fontSizeInPx}px`,
                lineHeight: '1.6',
                minHeight: '600px',
                position: 'relative',
                cursor: isCreatingTextBox ? 'crosshair' : 'default',
              }}
            >
              <div
                className="focus:outline-none text-gray-900 p-10"
                style={{
                  fontSize: `${fontSizeInPx}px`,
                  wordWrap: 'break-word',
                  overflowWrap: 'break-word',
                  whiteSpace: 'pre-wrap',
                  minHeight: '600px',
                  maxWidth: '100%',
                  overflowX: 'auto',
                  overflowY: 'auto',
                }}
                onClick={(e) => {
                  const target = e.target;

                  // If clicking directly on ProseMirror, let it handle focus naturally
                  const isProseMirrorClick = target.closest('.ProseMirror');
                  if (isProseMirrorClick) {
                    // Let ProseMirror handle its own clicks - don't interfere
                    return;
                  }

                  // Check if click is on an image or image container
                  const isImageClick = target.closest('.image-container') ||
                    target.tagName === 'IMG' ||
                    target.classList.contains('resize-handle');

                  // Check if click is on a text box
                  const isTextBoxClick = target.closest('.textbox-container');

                  // Deselect image if not clicking on image
                  if (!isImageClick && selectedImageId) {
                    setSelectedImageId(null);
                  }

                  // FIXED: Consolidated TextBox deselection and edit mode exit
                  // Handle TextBox deselection - clear both selected and editing states together
                  if (!isTextBoxClick) {
                    // Clear both selection and edit mode when clicking outside
                    if (selectedTextBoxId || editingTextBoxId) {
                      setSelectedTextBoxId(null);
                      setEditingTextBoxId(null);
                      setActiveTextBoxEditor(null);

                      // Focus main editor when exiting TextBox
                      if (editor && !editor.isDestroyed) {
                        editor.commands.focus();
                      }
                    }
                  }
                }}
              >
                <EditorContent editor={editor} />
              </div>

              {/* Render images as absolutely positioned divs */}
              {images.map((image) => {
                // Constrain image position within canvas bounds
                let constrainedX = image.x;
                let constrainedY = image.y;
                if (editorRef.current) {
                  const editorRect = editorRef.current.getBoundingClientRect();
                  const padding = 40; // Account for p-10 padding
                  const maxX = Math.max(0, editorRect.width - image.width - padding);
                  const maxY = Math.max(0, editorRect.height - image.height - padding);
                  constrainedX = Math.max(0, Math.min(image.x, maxX));
                  constrainedY = Math.max(0, Math.min(image.y, maxY));

                  // Update if constrained (use setTimeout to avoid render loop)
                  if (Math.abs(constrainedX - image.x) > 1 || Math.abs(constrainedY - image.y) > 1) {
                    setTimeout(() => {
                      setImages(prev => prev.map(img =>
                        img.id === image.id ? { ...img, x: constrainedX, y: constrainedY } : img
                      ));
                    }, 0);
                  }
                }

                return (
                  <div
                    key={image.id}
                    className="image-container"
                    style={{
                      position: 'absolute',
                      left: `${constrainedX}px`,
                      top: `${constrainedY}px`,
                      width: `${image.width}px`,
                      height: `${image.height}px`,
                      zIndex: selectedImageId === image.id ? 1000 : 100,
                      pointerEvents: 'auto',
                      transform: `rotate(${image.rotation || 0}deg)`,
                      transformOrigin: 'center center',
                      // Behind mode: semi-transparent and lower z-index
                      opacity: image.wrapMode === 'behind' ? 0.5 : 1,
                      zIndex: image.wrapMode === 'behind' ? 1 : (image.wrapMode === 'inFront' ? 999 : selectedImageId === image.id ? 999 : 998),
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedImageId(image.id);
                    }}
                  >
                    <img
                      src={image.src}
                      alt="Uploaded"
                      className="w-full h-full object-cover rounded select-none"
                      style={{
                        width: '100%',
                        height: '100%',
                        cursor: 'move', // All images can be dragged
                        border: selectedImageId === image.id ? '2px solid #3b82f6' : '2px solid #d1d5db',
                        boxShadow: selectedImageId === image.id ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
                        pointerEvents: 'auto',
                      }}
                      draggable={false}
                      onMouseDown={(e) => {
                        // Allow dragging for all modes
                        handleImageMouseDown(image.id, e);
                      }}
                    />

                    {selectedImageId === image.id && (
                      <>
                        {/* Rotation handle at top center */}
                        <div
                          className="rotation-handle"
                          style={{
                            position: 'absolute',
                            top: '-30px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '24px',
                            height: '24px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            borderRadius: '50%',
                            cursor: 'grab',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1002,
                            pointerEvents: 'auto',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '14px',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleRotationMouseDown(image.id, e);
                          }}
                          title="Rotate image"
                        >
                          ↻
                        </div>

                        {/* 8 Resize handles */}
                        {/* Top-left corner */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            top: '-6px',
                            left: '-6px',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'nw-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'nw');
                          }}
                        />

                        {/* Top center */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            top: '-6px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'n-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'n');
                          }}
                        />

                        {/* Top-right corner */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            top: '-6px',
                            right: '-6px',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'ne-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'ne');
                          }}
                        />

                        {/* Right center */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            top: '50%',
                            right: '-6px',
                            transform: 'translateY(-50%)',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'e-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'e');
                          }}
                        />

                        {/* Bottom-right corner */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            bottom: '-6px',
                            right: '-6px',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'se-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'se');
                          }}
                        />

                        {/* Bottom center */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            bottom: '-6px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 's-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 's');
                          }}
                        />

                        {/* Bottom-left corner */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            bottom: '-6px',
                            left: '-6px',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'sw-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'sw');
                          }}
                        />

                        {/* Left center */}
                        <div
                          className="resize-handle"
                          style={{
                            position: 'absolute',
                            top: '50%',
                            left: '-6px',
                            transform: 'translateY(-50%)',
                            width: '12px',
                            height: '12px',
                            backgroundColor: 'white',
                            border: '2px solid #3b82f6',
                            cursor: 'w-resize',
                            borderRadius: '50%',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                            zIndex: 1001,
                            pointerEvents: 'auto',
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            handleResizeMouseDown(image.id, e, 'w');
                          }}
                        />
                      </>
                    )}
                  </div>
                );
              })}

              {/* Render Text Boxes */}
              {textBoxes.map((textBox) => (
                <TextBox
                  key={textBox.id}
                  id={textBox.id}
                  x={textBox.x}
                  y={textBox.y}
                  width={textBox.width}
                  height={textBox.height}
                  borderColor={textBox.borderColor}
                  backgroundColor={textBox.backgroundColor}
                  showBorder={textBox.showBorder ?? true}
                  content={textBox.content}
                  isSelected={selectedTextBoxId === textBox.id}
                  isEditing={editingTextBoxId === textBox.id}
                  fontSize={fontSize}
                  onUpdate={handleTextBoxUpdate}
                  onSelect={handleTextBoxSelect}
                  onDelete={handleTextBoxDelete}
                  onStartEdit={handleTextBoxStartEdit}
                  onEditorReady={handleTextBoxEditorReady}
                  editorBounds={editorRef.current ? {
                    width: editorRef.current.offsetWidth,
                    height: editorRef.current.offsetHeight
                  } : null}
                />
              ))}

              {/* Render Image Layout Toolbar - for both absolute and TipTap images */}
              <ImageLayoutToolbar
                editor={editor}
                selectedImage={selectedImageId ? images.find(img => img.id === selectedImageId) : null}
                onUpdateImage={handleImageUpdate}
                onDeleteImage={handleImageDelete}
                onConvertToAbsolute={handleConvertToAbsolute}
                position={selectedImageId && (() => {
                  const selectedImage = images.find(img => img.id === selectedImageId);
                  if (!selectedImage || !editorRef.current) return { x: 100, y: 100 };

                  const editorRect = editorRef.current.getBoundingClientRect();
                  const editorWidth = editorRect.width;
                  const editorHeight = editorRect.height;

                  // Try positioning to right of image
                  let x = selectedImage.x + selectedImage.width + 10;
                  let y = selectedImage.y;

                  // If would go off right edge, position to left instead
                  if (x + 100 > editorWidth) {
                    x = Math.max(10, selectedImage.x - 110);
                  }

                  // If still off screen or negative, position above image
                  if (x < 10 || x + 100 > editorWidth) {
                    x = Math.min(editorWidth - 110, Math.max(10, selectedImage.x));
                    y = Math.max(10, selectedImage.y - 50);
                  }

                  return { x, y };
                })()}
              />

              {/* Text Box Preview Rectangle */}
              {textBoxPreview && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${textBoxPreview.x}px`,
                    top: `${textBoxPreview.y}px`,
                    width: `${textBoxPreview.width}px`,
                    height: `${textBoxPreview.height}px`,
                    border: '2px dashed #3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    pointerEvents: 'none',
                    zIndex: 999,
                  }}
                />
              )}
            </div>

            <div className="bg-gray-50 border-t border-gray-200 px-3 sm:px-4 lg:px-6 py-2">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>Rich Text Editor • {images.length} image{images.length !== 1 ? 's' : ''}</span>
                <span className="hidden sm:inline">
                  {selectedImageId
                    ? 'Image selected • Drag to move • Drag corner to resize • Press Backspace to delete'
                    : 'Click anywhere to type • Upload and drag images'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .tiptap-table {
          border-collapse: collapse;
          margin: 1em 0;
          table-layout: fixed;
          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box;
        }

        .tiptap-table td,
        .tiptap-table th {
          border: 2px solid #d1d5db;
          padding: 0.5em;
          position: relative;
          vertical-align: top;
          min-width: 100px;
          max-width: 100%;
          box-sizing: border-box;
          word-wrap: break-word;
          overflow-wrap: break-word;
        }

        .tiptap-table th {
          background-color: #f3f4f6;
          font-weight: bold;
        }

        .tiptap-table .selectedCell {
          background-color: #dbeafe;
        }

        .tiptap-table .column-resize-handle {
          background-color: #3b82f6;
          bottom: -2px;
          position: absolute;
          right: -2px;
          pointer-events: auto;
          top: 0;
          width: 4px;
          cursor: col-resize;
          z-index: 10;
        }

        .tiptap-table .column-resize-handle:hover {
          background-color: #2563eb;
          width: 6px;
        }

        /* CRITICAL: Force list styles to be visible */
        .ProseMirror ul {
          list-style-type: disc !important;
          list-style-position: outside !important;
          padding-left: 24px !important;
          margin: 8px 0 !important;
        }

        .ProseMirror ol {
          list-style-type: decimal !important;
          list-style-position: outside !important;
          padding-left: 24px !important;
          margin: 8px 0 !important;
        }

        .ProseMirror li {
          display: list-item !important;
          list-style-type: inherit !important;
          margin: 4px 0 !important;
        }

        /* Override prose classes */
        .prose .ProseMirror ul,
        .prose .ProseMirror ol {
          list-style-type: disc !important;
          padding-left: 24px !important;
        }

        .prose .ProseMirror ol {
          list-style-type: decimal !important;
        }
      `}</style>
    </div >
  );
}