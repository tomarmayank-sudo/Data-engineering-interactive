import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CodeBlockProps {
  title?: string;
  language: 'sql' | 'python' | 'yaml' | 'json';
  snippet: string;
}

const KEYWORD_SET = new Set([
  'SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'ORDER', 'LIMIT', 'JOIN', 'ON', 'AS',
  'CREATE', 'TABLE', 'USING', 'DELTA', 'CLUSTER', 'PARTITIONED', 'OPTIMIZE',
  'ZORDER', 'VACUUM', 'RETAIN', 'HOURS', 'MERGE', 'INTO', 'WHEN', 'MATCHED',
  'THEN', 'UPDATE', 'SET', 'INSERT', 'VALUES', 'NOT', 'AND', 'OR', 'WITH',
  'ALTER', 'ROW', 'FILTER', 'MASK', 'GRANT', 'TO', 'CATALOG', 'SCHEMA', 'VOLUME',
  'VERSION', 'TIMESTAMP', 'DESCRIBE', 'HISTORY', 'RESTORE', 'LIVE', 'STREAMING',
  'STREAM', 'CLOUD_FILES', 'TBLPROPERTIES', 'CONSTRAINT', 'EXPECT', 'DROP',
  'import', 'from', 'def', 'return', 'for', 'in', 'if', 'else', 'True', 'False',
  'None', 'spark', 'read', 'readStream', 'write', 'writeStream', 'format',
  'option', 'options', 'load', 'save', 'table', 'toTable', 'trigger', 'groupBy',
  'agg', 'join', 'broadcast', 'filter', 'select', 'withColumn', 'withWatermark',
  'conf', 'sql',
]);

function renderHighlightedLine(line: string, lang: CodeBlockProps['language']) {
  const trimmed = line.trimStart();
  if (
    (lang === 'sql' && trimmed.startsWith('--')) ||
    ((lang === 'python' || lang === 'yaml') && trimmed.startsWith('#'))
  ) {
    return <span className="text-[#6F7872] italic">{line}</span>;
  }

  // Split preserving strings, numbers, words, and punctuation
  const tokens = line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g);

  return tokens.map((tok, i) => {
    if (!tok) return null;
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
      return (
        <span key={i} className="text-[#1E6B43]">
          {tok}
        </span>
      );
    }
    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      return (
        <span key={i} className="text-[#B45309]">
          {tok}
        </span>
      );
    }
    if (KEYWORD_SET.has(tok) || KEYWORD_SET.has(tok.toUpperCase())) {
      const isUpperSql = lang === 'sql' && KEYWORD_SET.has(tok.toUpperCase());
      const isPy = lang === 'python' && KEYWORD_SET.has(tok);
      if (isUpperSql || isPy) {
        return (
          <span key={i} className="text-[#2B5B84] font-medium">
            {tok}
          </span>
        );
      }
    }
    return <span key={i}>{tok}</span>;
  });
}

export function CodeBlock({ title, language, snippet }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const lines = snippet.trim().split('\n');

  return (
    <div className="rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#F3EFE6] border-b border-[#E2DBD0]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
            {language}
          </span>
          {title && (
            <>
              <span className="text-[#C8C0B2]" aria-hidden="true">·</span>
              <span className="text-[11px] font-medium text-[#1F2421] truncate">{title}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono text-[#525954] hover:text-[#1F2421] hover:bg-[#EAE4D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Copy code snippet"
        >
          {copied ? <Check className="w-3 h-3 text-[#1E6B43]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[11.5px] leading-[1.55] font-mono text-[#1F2421] bg-[#FFFEFB]">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="whitespace-pre">
              {renderHighlightedLine(line, language)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
