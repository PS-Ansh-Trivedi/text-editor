import { Node } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';

/**
 * ArticleLink Extension
 * 
 * Automatically converts patterns like #=OpenArticle=#/18949 into clickable links
 * that display as "open article #18949" and link to the article URL.
 * 
 * Pattern: #=OpenArticle=#/[number]
 * Display: open article #[number]
 * URL: https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article=[number]
 */
export const ArticleLink = Node.create({
    name: 'articleLink',

    group: 'inline',

    inline: true,

    atom: true, // Treat as atomic unit (cannot edit content, only delete/replace)

    addAttributes() {
        return {
            articleId: {
                default: null,
                parseHTML: element => element.getAttribute('data-article-id'),
                renderHTML: attributes => {
                    if (!attributes.articleId) {
                        return {};
                    }
                    return {
                        'data-article-id': attributes.articleId,
                    };
                },
            },
            href: {
                default: null,
                parseHTML: element => element.getAttribute('href'),
                renderHTML: attributes => {
                    if (!attributes.href) {
                        return {};
                    }
                    return {
                        href: attributes.href,
                    };
                },
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: 'a[data-article-id]',
            },
        ];
    },

    renderHTML({ node, HTMLAttributes }) {
        const articleId = node.attrs.articleId;
        const href = node.attrs.href || `https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article=${articleId}`;

        return [
            'a',
            {
                ...HTMLAttributes,
                href,
                target: '_blank',
                rel: 'noopener noreferrer',
                class: 'article-link',
                'data-article-id': articleId,
            },
            `open article #${articleId}`,
        ];
    },

    addCommands() {
        return {
            setArticleLink: (articleId) => ({ commands }) => {
                const href = `https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article=${articleId}`;
                return commands.insertContent({
                    type: this.name,
                    attrs: {
                        articleId,
                        href,
                    },
                });
            },
        };
    },

    addProseMirrorPlugins() {
        return [
            new Plugin({
                key: new PluginKey('articleLinkAutoConvert'),
                props: {
                    handleTextInput: (view, from, to, text) => {
                        // Check if user typed a space (trigger for conversion)
                        if (text !== ' ') {
                            return false;
                        }

                        const { state } = view;
                        const { doc, tr } = state;

                        // Get text before cursor
                        const textBefore = doc.textBetween(Math.max(0, from - 50), from, '\n', '\n');

                        // Pattern: #=OpenArticle=#/[number] (case-insensitive)
                        const pattern = /#=OpenArticle=#\/(\d+)$/i;
                        const match = textBefore.match(pattern);

                        if (match) {
                            const articleId = match[1];
                            const matchStart = from - match[0].length;
                            const matchEnd = from;

                            // Create the article link node
                            const href = `https://insightchemicals.3eiq.com/Enhancement/DesktopModules/News/NewsArticle.aspx?article=${articleId}`;
                            const articleLinkNode = state.schema.nodes.articleLink.create({
                                articleId,
                                href,
                            });

                            // Replace the pattern with the link node, then add the space
                            tr.replaceRangeWith(matchStart, matchEnd, articleLinkNode);
                            tr.insertText(' ', matchStart + 1);

                            view.dispatch(tr);
                            return true;
                        }

                        return false;
                    },
                },
            }),
        ];
    },
});

export default ArticleLink;
