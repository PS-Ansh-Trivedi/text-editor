/**
 * TipTap Image Commands
 * 
 * Helper functions to insert and update images in TipTap with wrap modes
 */

/**
 * Insert image into TipTap editor with wrap mode
 */
export const insertTipTapImage = (editor, imageData) => {
    if (!editor) return false;

    const { src, wrapMode = 'inline', floatDirection = 'none', width } = imageData;

    editor.chain().focus().setImage({
        src,
        'data-wrap-mode': wrapMode,
        'data-float-direction': floatDirection,
        ...(width && { width: `${width}px` })
    }).run();

    return true;
};

/**
 * Update selected TipTap image attributes
 */
export const updateTipTapImage = (editor, attributes) => {
    if (!editor) return false;

    editor.chain().focus().updateAttributes('image', attributes).run();

    return true;
};

/**
 * Get currently selected image from TipTap
 */
export const getSelectedImage = (editor) => {
    if (!editor) return null;

    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;

    // Check if selection is an image
    const node = state.doc.nodeAt(selection.from);
    if (node && node.type.name === 'image') {
        return {
            node,
            pos: selection.from,
            attrs: node.attrs
        };
    }

    return null;
};

/**
 * Delete currently selected image - FIXED VERSION
 * Only deletes the image node, not surrounding content
 */
export const deleteSelectedImage = (editor) => {
    if (!editor) return false;

    const { state } = editor;
    const { selection } = state;
    const node = state.doc.nodeAt(selection.from);

    // Only delete if it's actually an image
    if (node && node.type.name === 'image') {
        const { from, to } = selection;
        const imageSize = node.nodeSize;

        // Delete just the image node
        editor.chain()
            .focus()
            .deleteRange({ from, to: from + imageSize })
            .run();

        return true;
    }

    return false;
};
