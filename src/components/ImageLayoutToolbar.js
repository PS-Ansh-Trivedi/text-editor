import React, { useState, useEffect, useRef } from 'react';
import {
    AlignLeft,
    AlignRight,
    Minus,
    Layers,
    Square,
    PanelTop,
    X,
    Settings,
    Maximize2
} from 'lucide-react';
import { updateTipTapImage, deleteSelectedImage } from '../utils/tipTapImageCommands';

/**
 * ImageLayoutToolbar - WITH RESIZE CONTROLS
 */
const ImageLayoutToolbar = ({
    editor,
    selectedImage,
    onUpdateImage,
    onDeleteImage,
    onConvertToAbsolute,
    position
}) => {
    const [showPanel, setShowPanel] = useState(false);
    const [selectedTipTapImage, setSelectedTipTapImage] = useState(null);
    const [calculatedPosition, setCalculatedPosition] = useState(null);
    const [tipTapImageWidth, setTipTapImageWidth] = useState(300);
    const [adjustedPosition, setAdjustedPosition] = useState({ x: 100, y: 100 });
    const toolbarRef = useRef(null);

    // Check for selected TipTap image
    useEffect(() => {
        if (!editor) return;

        const updateSelection = () => {
            const { state } = editor;
            const { selection } = state;
            const node = state.doc.nodeAt(selection.from);

            if (node && node.type.name === 'image') {
                setSelectedTipTapImage({
                    node,
                    attrs: node.attrs,
                    pos: selection.from
                });

                // Set current width
                const currentWidth = node.attrs.width ? parseInt(node.attrs.width) : 300;
                setTipTapImageWidth(currentWidth);

                // Calculate position
                setTimeout(() => {
                    const { view } = editor;
                    const coords = view.coordsAtPos(selection.from);
                    const editorRect = view.dom.getBoundingClientRect();

                    setCalculatedPosition({
                        x: coords.right - editorRect.left + 10,
                        y: coords.top - editorRect.top
                    });
                }, 10);
            } else {
                setSelectedTipTapImage(null);
                setCalculatedPosition(null);
            }
        };

        editor.on('selectionUpdate', updateSelection);
        editor.on('update', updateSelection);
        updateSelection();

        return () => {
            editor.off('selectionUpdate', updateSelection);
            editor.off('update', updateSelection);
        };
    }, [editor]);

    // Viewport boundary detection - IMPROVED VERSION
    useEffect(() => {
        const toolbarPos = position || calculatedPosition || { x: 100, y: 100 };

        // Wait for panel to exist
        setTimeout(() => {
            if (!toolbarRef.current) {
                setAdjustedPosition(toolbarPos);
                return;
            }

            const panel = toolbarRef.current.querySelector('.layout-panel');
            if (!panel || !showPanel) {
                setAdjustedPosition(toolbarPos);
                return;
            }


            // Get actual panel dimensions
            const panelRect = panel.getBoundingClientRect();

            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;

            let newX = toolbarPos.x;
            let newY = toolbarPos.y;

            // Panel dimensions (use actual or fallback)
            const panelWidth = panelRect.width || 380;
            const panelHeight = panelRect.height || 500;

            const MARGIN = 20; // Safety margin from edges

            // Check right boundary - if panel would overflow right edge
            if (newX + panelWidth > viewportWidth - MARGIN) {
                // Try positioning to LEFT of trigger button
                newX = toolbarPos.x - panelWidth - 10;

                // If still off left edge, clamp to left margin
                if (newX < MARGIN) {
                    newX = viewportWidth - panelWidth - MARGIN;
                }
            }

            // Check bottom boundary
            if (newY + panelHeight > viewportHeight - MARGIN) {
                newY = viewportHeight - panelHeight - MARGIN;
            }

            // Check top boundary
            if (newY < MARGIN) {
                newY = MARGIN;
            }

            // Final left boundary check
            if (newX < MARGIN) {
                newX = MARGIN;
            }

            // Final right boundary check (absolute safety)
            if (newX + panelWidth > viewportWidth - MARGIN) {
                newX = viewportWidth - panelWidth - MARGIN;
            }

            setAdjustedPosition({ x: newX, y: newY });
        }, 10);
    }, [position, calculatedPosition, showPanel]);

    const hasSelection = selectedImage || selectedTipTapImage;
    if (!hasSelection) return null;

    const currentWrapMode = selectedTipTapImage
        ? (selectedTipTapImage.attrs['data-wrap-mode'] || 'inline')
        : (selectedImage?.wrapMode || 'inFront');

    const currentFloatDirection = selectedTipTapImage
        ? (selectedTipTapImage.attrs['data-float-direction'] || 'none')
        : (selectedImage?.floatDirection || 'none');

    /**
     * Handle TipTap image resize
     */
    const handleTipTapResize = (newWidth) => {
        if (!selectedTipTapImage || !editor) return;

        const width = Math.max(50, Math.min(800, parseInt(newWidth) || 300));
        setTipTapImageWidth(width);

        updateTipTapImage(editor, {
            width: `${width}px`
        });
    };

    /**
     * Handle wrap mode change
     */
    const handleWrapModeChange = (wrapMode, floatDirection = 'none') => {
        console.log('\n🎯 MODE CHANGE:', { wrapMode, floatDirection });
        setShowPanel(false);

        if (selectedTipTapImage) {
            if (wrapMode === 'behind' || wrapMode === 'inFront') {
                console.log('🔀 Converting TipTap → Absolute');

                if (onConvertToAbsolute) {
                    const imageData = {
                        src: selectedTipTapImage.attrs.src,
                        width: selectedTipTapImage.attrs.width,
                        height: selectedTipTapImage.attrs.height,
                        wrapMode
                    };

                    onConvertToAbsolute(imageData);
                    deleteSelectedImage(editor);
                    console.log('✅ Converted to absolute');
                }
            } else {
                updateTipTapImage(editor, {
                    'data-wrap-mode': wrapMode,
                    'data-float-direction': floatDirection
                });

                setTimeout(() => {
                    if (editor && !editor.isDestroyed) {
                        editor.commands.focus();
                    }
                }, 50);
            }

        } else if (selectedImage) {
            if (wrapMode === 'behind' || wrapMode === 'inFront') {
                const updated = { ...selectedImage, wrapMode, floatDirection };
                onUpdateImage(updated);
            } else {
                if (editor && !editor.isDestroyed) {
                    editor.chain().focus().setImage({
                        src: selectedImage.src,
                        'data-wrap-mode': wrapMode,
                        'data-float-direction': floatDirection,
                        width: `${selectedImage.width}px`,
                        height: `${selectedImage.height}px`
                    }).run();

                    onDeleteImage(selectedImage.id);
                }
            }
        }
    };

    const handleDelete = () => {
        if (selectedTipTapImage) {
            deleteSelectedImage(editor);
        } else if (selectedImage) {
            onDeleteImage(selectedImage.id);
        }
        setShowPanel(false);
    };

    const wrapModes = [
        { id: 'inline', label: 'In Line', icon: Minus },
        { id: 'square-left', label: 'Square Left', icon: AlignLeft, wrapMode: 'square', direction: 'left' },
        { id: 'square-right', label: 'Square Right', icon: AlignRight, wrapMode: 'square', direction: 'right' },
        { id: 'tight-left', label: 'Tight Left', icon: AlignLeft, wrapMode: 'tight', direction: 'left' },
        { id: 'tight-right', label: 'Tight Right', icon: AlignRight, wrapMode: 'tight', direction: 'right' },
        { id: 'topBottom', label: 'Top & Bottom', icon: PanelTop },
        { id: 'behind', label: 'Behind Text', icon: Layers },
        { id: 'inFront', label: 'In Front', icon: Square }
    ];

    const isActive = (mode) => {
        if (mode.wrapMode) {
            return currentWrapMode === mode.wrapMode && currentFloatDirection === mode.direction;
        }
        return currentWrapMode === mode.id;
    };

    const toolbarPos = position || calculatedPosition || { x: 100, y: 100 };

    return (
        <div
            ref={toolbarRef}
            className="image-layout-toolbar"
            style={{
                position: 'absolute',
                left: `${adjustedPosition.x}px`,
                top: `${adjustedPosition.y}px`,
                zIndex: 1000
            }}
        >
            <button
                onClick={() => setShowPanel(!showPanel)}
                className="toolbar-trigger"
                title="Layout Options"
            >
                <Settings size={16} />
                <span>Layout</span>
            </button>

            {showPanel && (
                <div className="layout-panel">
                    <div className="panel-header">
                        <h4>Image Layout</h4>
                        <button onClick={() => setShowPanel(false)} aria-label="Close">
                            <X size={16} />
                        </button>
                    </div>


                    <div className="wrap-modes-section">
                        <h5>Text Wrapping</h5>
                        <div className="modes-grid">
                            {wrapModes.map(mode => {
                                const Icon = mode.icon;
                                return (
                                    <button
                                        key={mode.id}
                                        onClick={() => {
                                            if (mode.wrapMode) {
                                                handleWrapModeChange(mode.wrapMode, mode.direction);
                                            } else {
                                                handleWrapModeChange(mode.id);
                                            }
                                        }}
                                        className={`mode-button ${isActive(mode) ? 'active' : ''}`}
                                        title={mode.label}
                                    >
                                        <Icon size={20} />
                                        <span>{mode.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <button
                        onClick={handleDelete}
                        className="delete-button"
                    >
                        <X size={16} />
                        Remove Image
                    </button>
                </div>
            )}
        </div>
    );
};

export default ImageLayoutToolbar;
