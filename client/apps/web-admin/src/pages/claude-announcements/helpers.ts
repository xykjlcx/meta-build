// 公告模块 — 工具函数

import { CATEGORIES, PRIORITIES, STATUSES } from './constants';
import type { AnnCategory, AnnPriority, AnnStatus } from './types';

// ---- 元数据查找 ----
export function getCategory(id: string): AnnCategory {
  return CATEGORIES.find((c) => c.id === id) ?? (CATEGORIES[CATEGORIES.length - 1] as AnnCategory);
}

export function getPriority(id: string): AnnPriority {
  return PRIORITIES.find((p) => p.id === id) ?? (PRIORITIES[2] as AnnPriority);
}

export function getStatus(id: string): AnnStatus {
  return STATUSES.find((s) => s.id === id) ?? (STATUSES[0] as AnnStatus);
}

// ---- 日期格式化 ----
/**
 * 格式化日期为 "YYYY-MM-DD · HH:mm"
 * 输入可以是 ISO 8601 或 "YYYY-MM-DD HH:mm"
 */
export function fmtDate(s: string | null | undefined): string {
  if (!s) return '—';
  const normalized = s.replace('T', ' ').slice(0, 16);
  const parts = normalized.split(' ');
  return parts[0] + (parts[1] ? ` · ${parts[1]}` : '');
}

// ---- Markdown 渲染（最小安全实现，对齐 prototype）----
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInline(s: string): string {
  let result = escapeHtml(s);
  result = result.replace(/`([^`]+)`/g, (_, c: string) => `<code>${c}</code>`);
  result = result.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt: string, u: string) => `<img alt="${alt}" src="${u}" />`,
  );
  result = result.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_, t: string, u: string) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`,
  );
  result = result.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  result = result.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  return result;
}

export function renderMarkdown(src: string): string {
  if (!src) return '';
  // 如果内容已是 HTML（以 < 开头），直接返回
  if (src.trimStart().startsWith('<')) return src;

  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;
  const isBlank = (l: string) => /^\s*$/.test(l);

  while (i < lines.length) {
    const line = lines[i];
    if (line === undefined || isBlank(line)) {
      i++;
      continue;
    }

    // HR
    if (/^\s*---+\s*$/.test(line)) {
      out.push('<hr/>');
      i++;
      continue;
    }

    // Heading
    const hm = line.match(/^(#{1,6})\s+(.*)$/);
    if (hm) {
      const level = (hm[1] ?? '').length;
      const text = hm[2] ?? '';
      out.push(`<h${level}>${renderInline(text)}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? '')) {
        buf.push((lines[i] ?? '').replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${renderInline(buf.join(' '))}</blockquote>`);
      continue;
    }

    // Code fence
    if (/^```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i] ?? '')) {
        buf.push(lines[i] ?? '');
        i++;
      }
      i++;
      out.push(`<pre><code>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }

    // Table
    const nextLine = lines[i + 1] ?? '';
    if (
      /\|/.test(line) &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(nextLine)
    ) {
      const header = line
        .split('|')
        .map((s) => s.trim())
        .filter((s, idx, arr) => !(idx === 0 && s === '') && !(idx === arr.length - 1 && s === ''));
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /\|/.test(lines[i] ?? '') && !isBlank(lines[i] ?? '')) {
        rows.push(
          (lines[i] ?? '')
            .split('|')
            .map((s) => s.trim())
            .filter(
              (s, idx, arr) => !(idx === 0 && s === '') && !(idx === arr.length - 1 && s === ''),
            ),
        );
        i++;
      }
      const head = `<thead><tr>${header.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
      const body = `<tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      out.push(`<table class="md-table">${head}${body}</table>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i] ?? '')) {
        buf.push(`<li>${renderInline((lines[i] ?? '').replace(/^\s*[-*]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${buf.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? '')) {
        buf.push(`<li>${renderInline((lines[i] ?? '').replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol>${buf.join('')}</ol>`);
      continue;
    }

    // Paragraph
    const buf: string[] = [line];
    i++;
    while (
      i < lines.length &&
      !isBlank(lines[i] ?? '') &&
      !/^(#{1,6}\s|>|```|---|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i] ?? '') &&
      !(
        /\|/.test(lines[i] ?? '') &&
        i + 1 < lines.length &&
        /^\s*\|?\s*:?-+:?/.test(lines[i + 1] ?? '')
      )
    ) {
      buf.push(lines[i] ?? '');
      i++;
    }
    out.push(`<p>${renderInline(buf.join(' '))}</p>`);
  }
  return out.join('\n');
}

// ---- 内容摘要（截取前 120 字符）----
export function extractSummary(content: string): string {
  const plain = content
    .replace(/<[^>]+>/g, ' ')
    .replace(/#+\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > 120 ? `${plain.slice(0, 120)}…` : plain;
}

// ---- 封面色（按 category fallback）----
export function defaultCoverTone(category: string): string {
  const map: Record<string, string> = {
    policy: '#c0392b',
    product: '#5b8def',
    event: '#8e44ad',
    ops: '#e67e22',
    hr: '#16a085',
    other: '#7f8c8d',
  };
  return map[category] ?? '#D97757';
}

// ---- 作者 initials ----
export function authorInitials(name: string): string {
  if (!name) return '?';
  return name.slice(0, 2).toUpperCase();
}

// ---- 作者头像颜色（稳定 hash）----
const AVATAR_COLORS = [
  '#D97757',
  '#5b8def',
  '#16a085',
  '#e67e22',
  '#8e44ad',
  '#c0392b',
  '#1abc9c',
  '#7f8c8d',
];
export function authorColor(name: string): string {
  let hash = 0;
  for (let k = 0; k < name.length; k++) hash = name.charCodeAt(k) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length] ?? '#D97757';
}
