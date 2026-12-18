'use client';
import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold" style={{ color: 'var(--tx-0)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded text-[12.5px] font-mono"
          style={{
            background: 'var(--ac-bg)',
            border: '1px solid var(--ac-bdr)',
            color: 'var(--ac-dim)',
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function isTableRow(line: string): boolean {
  return /^\|.*\|$/.test(line.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|[\s:|-]+\|$/.test(line.trim());
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split('|')
    .map(c => c.trim());
}

export default function MarkdownReading({
  text,
  streaming = false,
}: {
  text: string;
  streaming?: boolean;
}) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (trimmed === '') {
      nodes.push(<div key={`sp-${i}`} className="h-1.5" />);
      i += 1;
      continue;
    }

    // Tiêu đề mục chính: `## Tên mục` hoặc `**【Tên mục】**` / `【Tên mục】`
    const sectionMatch =
      trimmed.match(/^##\s+(.+)$/) ??
      trimmed.match(/^\*\*【(.+?)】\*\*$/) ??
      trimmed.match(/^【(.+?)】$/);
    if (sectionMatch) {
      const heading = sectionMatch[1].replace(/[【】]/g, '').trim();
      nodes.push(
        <div
          key={`h2-${i}`}
          className="mt-5 mb-2 first:mt-0 pl-3 py-0.5"
          style={{ borderLeft: '3px solid var(--ac)' }}
        >
          <h4
            className="text-[15.5px] font-semibold tracking-tight leading-snug"
            style={{ color: 'var(--ac-dim)' }}
          >
            {heading}
          </h4>
        </div>,
      );
      i += 1;
      continue;
    }

    // Tiêu đề cấp 1 hoặc cấp 3+
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const heading = headingMatch[2].replace(/[【】]/g, '').trim();
      nodes.push(
        <div key={`h-${i}`} className={level <= 2 ? 'mt-5 mb-2 first:mt-0' : 'mt-3.5 mb-1.5'}>
          <div
            className={
              level <= 2
                ? 'text-[16px] font-bold leading-snug'
                : 'text-[14.5px] font-semibold leading-snug'
            }
            style={{ color: 'var(--tx-0)' }}
          >
            {heading}
          </div>
        </div>,
      );
      i += 1;
      continue;
    }

    // Bảng Markdown
    if (isTableRow(trimmed) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = parseTableCells(trimmed);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && isTableRow(lines[j])) {
        rows.push(parseTableCells(lines[j]));
        j += 1;
      }
      nodes.push(
        <div
          key={`tbl-${i}`}
          className="my-3 overflow-x-auto rounded-xl"
          style={{ border: '1px solid var(--bdr-med)', background: 'var(--bg-card)' }}
        >
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr style={{ background: 'var(--bg-2)', borderBottom: '1px solid var(--bdr-med)' }}>
                {headers.map((h, hi) => (
                  <th
                    key={hi}
                    className="px-3 py-2 font-semibold whitespace-nowrap"
                    style={{ color: 'var(--tx-0)' }}
                  >
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} style={{ borderTop: '1px solid var(--bdr)' }}>
                  {row.map((cell, ci) => (
                    <td
                      key={ci}
                      className="px-3 py-2 align-top leading-relaxed"
                      style={{ color: 'var(--tx-1)' }}
                    >
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      i = j;
      continue;
    }

    if (trimmed === '---' || trimmed === '———') {
      nodes.push(
        <div
          key={`hr-${i}`}
          className="my-3"
          style={{ borderTop: '1px solid var(--bdr-med)' }}
        />,
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 px-3.5 py-2 rounded-r-lg text-[13.5px] leading-[1.7] italic"
          style={{
            borderLeft: '2.5px solid var(--ac)',
            background: 'var(--bg-card)',
            color: 'var(--tx-2)',
          }}
        >
          {renderInline(trimmed.slice(2))}
        </blockquote>,
      );
      i += 1;
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      nodes.push(
        <div
          key={`li-${i}`}
          className="flex gap-2.5 text-[14.5px] leading-[1.75] pl-0.5"
          style={{ color: 'var(--tx-1)' }}
        >
          <span
            className="shrink-0 mt-[3px] text-[13px]"
            style={{ color: 'var(--ac)' }}
          >
            •
          </span>
          <span className="min-w-0 flex-1">{renderInline(bulletMatch[1])}</span>
        </div>,
      );
      i += 1;
      continue;
    }

    const numMatch = trimmed.match(/^(\d+[.)])\s+(.+)$/);
    if (numMatch) {
      nodes.push(
        <div
          key={`ol-${i}`}
          className="flex gap-2 text-[14.5px] leading-[1.75] pl-0.5"
          style={{ color: 'var(--tx-1)' }}
        >
          <span
            className="shrink-0 font-semibold text-[13.5px]"
            style={{ color: 'var(--ac-dim)' }}
          >
            {numMatch[1]}
          </span>
          <span className="min-w-0 flex-1">{renderInline(numMatch[2])}</span>
        </div>,
      );
      i += 1;
      continue;
    }

    nodes.push(
      <p
        key={`p-${i}`}
        className="text-[14.5px] leading-[1.75]"
        style={{ color: 'var(--tx-1)' }}
      >
        {renderInline(trimmed)}
      </p>,
    );
    i += 1;
  }

  return (
    <div className="space-y-1.5 select-text">
      {nodes}
      {streaming && (
        <span
          className="inline-block w-2 h-4 ml-1 animate-pulse rounded-sm align-middle"
          style={{ background: 'var(--ac)' }}
        />
      )}
    </div>
  );
}
