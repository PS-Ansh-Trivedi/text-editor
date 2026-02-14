import Image from '@tiptap/extension-image';
import { mergeAttributes } from '@tiptap/core';

export const CustomImage = Image.extend({
    name: 'customImage',

    addAttributes() {
        return {
            ...this.parent?.(),

            // Wrapping mode attribute
            wrapMode: {
                default: 'inline',
                parseHTML: element => element.getAttribute('data-wrap-mode') || 'inline',
                renderHTML: attributes => {
                    if (!attributes.wrapMode) return {};
                    return {
                        'data-wrap-mode': attributes.wrapMode,
                    };
                },
            },

            // Float direction for square/tight modes
            floatDirection: {
                default: 'left',
                parseHTML: element => element.getAttribute('data-float-direction') || 'left',
                renderHTML: attributes => {
                    if (!attributes.floatDirection) return {};
                    return {
                        'data-float-direction': attributes.floatDirection,
                    };
                },
            },

            // Position mode (relative = move with text, absolute = fixed position)
            positionMode: {
                default: 'relative',
                parseHTML: element => element.getAttribute('data-position-mode') || 'relative',
                renderHTML: attributes => {
                    if (!attributes.positionMode) return {};
                    return {
                        'data-position-mode': attributes.positionMode,
                    };
                },
            },

            // Image ID for tracking
            imageId: {
                default: null,
                parseHTML: element => element.getAttribute('data-image-id'),
                renderHTML: attributes => {
                    if (!attributes.imageId) return {};
                    return {
                        'data-image-id': attributes.imageId,
                    };
                },
            },
        };
    },

    renderHTML({ HTMLAttributes }) {
        const { wrapMode, floatDirection } = HTMLAttributes;

        // Build CSS class based on wrap mode and float direction
        let className = 'editor-image';

        if (wrapMode === 'square' || wrapMode === 'tight') {
            className += ` image-wrap-${wrapMode}-${floatDirection}`;
        } else {
            className += ` image-wrap-${wrapMode}`;
        }

        return [
            'img',
            mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
                class: className,
            }),
        ];
    },

    addCommands() {
        return {
            ...this.parent?.(),

            setImageWrapMode: (wrapMode, floatDirection = 'left') => ({ commands }) => {
                return commands.updateAttributes(this.name, {
                    wrapMode,
                    floatDirection,
                });
            },

            setImagePositionMode: (positionMode) => ({ commands }) => {
                return commands.updateAttributes(this.name, {
                    positionMode,
                });
            },
        };
    },
});

export default CustomImage;
