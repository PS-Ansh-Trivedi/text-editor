import Image from '@tiptap/extension-image';

/**
 * Custom Image Extension with Wrap Mode Support
 * SIMPLE VERSION - No custom NodeView, just attribute support
 */
const CustomImage = Image.extend({
    name: 'image',

    addAttributes() {
        return {
            ...this.parent?.(),

            'data-wrap-mode': {
                default: 'inline',
                parseHTML: element => element.getAttribute('data-wrap-mode') || 'inline',
                renderHTML: attributes => {
                    if (!attributes['data-wrap-mode']) {
                        return {};
                    }
                    return {
                        'data-wrap-mode': attributes['data-wrap-mode']
                    };
                }
            },

            'data-float-direction': {
                default: 'none',
                parseHTML: element => element.getAttribute('data-float-direction') || 'none',
                renderHTML: attributes => {
                    if (!attributes['data-float-direction']) {
                        return {};
                    }
                    return {
                        'data-float-direction': attributes['data-float-direction']
                    };
                }
            }
        };
    }
});

export default CustomImage;
