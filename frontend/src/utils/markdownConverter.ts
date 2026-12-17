import { marked } from 'marked';
import TurndownService from 'turndown';

const turndownService = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
    emDelimiter: '*',
});

turndownService.addRule('strikethrough', {
    filter: ['del', 's'],
    replacement: (content) => `~~${content}~~`,
});

export function markdownToHtml(markdown: string): string {
    if (!markdown.trim()) return '';
    const html = marked.parse(markdown, {
        async: false,
        breaks: true,
        gfm: true,
    });
    return typeof html === 'string' ? html : '';
}

export function htmlToMarkdown(html: string): string {
    if (!html || html === '<p></p>') return '';
    return turndownService.turndown(html);
}