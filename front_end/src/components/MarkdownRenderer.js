"use client";

import styles from './MarkdownRenderer.module.css';

/**
 * Lightweight Markdown Renderer — no external deps.
 * Supports: headings (# ## ###), bold (**), italic (*),
 * inline code (`), fenced code blocks (```), ordered & unordered lists.
 */

function parseInline(text) {
  // Bold + italic together (***text***)
  text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  // Bold (**text**)
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic (*text*)
  text = text.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
  // Inline code (`code`)
  text = text.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>');
  // Links [text](url)
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return text;
}

function parseMarkdown(markdown) {
  if (!markdown) return [];

  const lines = markdown.split('\n');
  const tokens = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      tokens.push({ type: 'code', lang, content: codeLines.join('\n') });
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      tokens.push({ type: 'hr' });
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headingMatch) {
      tokens.push({ type: 'heading', level: headingMatch[1].length, content: headingMatch[2] });
      i++;
      continue;
    }

    // Unordered list
    if (/^(\s*)([-*+])\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^(\s*)([-*+])\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^(\s*)([-*+])\s+/, ''));
        i++;
      }
      tokens.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i++;
      }
      tokens.push({ type: 'ol', items });
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      tokens.push({ type: 'blockquote', content: quoteLines.join('\n') });
      continue;
    }

    // Empty line
    if (line.trim() === '') {
      tokens.push({ type: 'blank' });
      i++;
      continue;
    }

    // Paragraph
    tokens.push({ type: 'paragraph', content: line });
    i++;
  }

  return tokens;
}

export default function MarkdownRenderer({ content }) {
  if (!content) return null;

  const tokens = parseMarkdown(content);

  return (
    <div className={styles.markdown}>
      {tokens.map((token, idx) => {
        switch (token.type) {
          case 'heading': {
            const Tag = `h${token.level}`;
            return (
              <Tag
                key={idx}
                className={styles[`h${token.level}`]}
                dangerouslySetInnerHTML={{ __html: parseInline(token.content) }}
              />
            );
          }
          case 'paragraph':
            return (
              <p
                key={idx}
                className={styles.p}
                dangerouslySetInnerHTML={{ __html: parseInline(token.content) }}
              />
            );
          case 'ul':
            return (
              <ul key={idx} className={styles.ul}>
                {token.items.map((item, j) => (
                  <li key={j} dangerouslySetInnerHTML={{ __html: parseInline(item) }} />
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={idx} className={styles.ol}>
                {token.items.map((item, j) => (
                  <li key={j} dangerouslySetInnerHTML={{ __html: parseInline(item) }} />
                ))}
              </ol>
            );
          case 'code':
            return (
              <div key={idx} className={styles.codeBlock}>
                {token.lang && <span className={styles.codeLang}>{token.lang}</span>}
                <pre><code>{token.content}</code></pre>
              </div>
            );
          case 'blockquote':
            return (
              <blockquote key={idx} className={styles.blockquote}>
                <p dangerouslySetInnerHTML={{ __html: parseInline(token.content) }} />
              </blockquote>
            );
          case 'hr':
            return <hr key={idx} className={styles.hr} />;
          case 'blank':
            return null;
          default:
            return null;
        }
      })}
    </div>
  );
}
