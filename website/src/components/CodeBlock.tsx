import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  compact?: boolean;
}

interface Token {
  text: string;
  className?: string;
}

const TS_KEYWORDS = new Set([
  'import',
  'export',
  'from',
  'const',
  'let',
  'var',
  'function',
  'return',
  'type',
  'interface',
  'async',
  'await',
  'new',
  'if',
  'else',
  'for',
  'of',
  'in',
  'as',
  'default',
  'true',
  'false',
  'null',
  'undefined',
]);

const CLI_COMMANDS = new Set([
  'npm',
  'npx',
  'pnpm',
  'yarn',
  'bun',
  'node',
  'blob-creator',
  'install',
  'add',
  'generate',
  'studio',
  'list',
  'run',
]);

function tokenizeBash(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(--?[a-zA-Z0-9-]+)|(\b\d+(?:\.\d+)?\b)|(\S+)|(\s+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(code)) !== null) {
    const [full, comment, str, flag, num, word, ws] = match;
    if (comment) {
      tokens.push({ text: comment, className: 'text-zinc-500 italic' });
    } else if (str) {
      tokens.push({ text: str, className: 'text-emerald-300' });
    } else if (flag) {
      tokens.push({ text: flag, className: 'text-amber-200' });
    } else if (num) {
      tokens.push({ text: num, className: 'text-violet-300' });
    } else if (word) {
      if (word === '$' || word === '\\') {
        tokens.push({ text: word, className: 'text-zinc-500' });
      } else if (CLI_COMMANDS.has(word)) {
        tokens.push({ text: word, className: 'text-[#FF6B52] font-medium' });
      } else if (word.includes('=') && !word.startsWith('http')) {
        const eq = word.indexOf('=');
        tokens.push({ text: word.slice(0, eq), className: 'text-sky-300' });
        tokens.push({ text: '=', className: 'text-zinc-500' });
        tokens.push({ text: word.slice(eq + 1), className: 'text-emerald-300' });
      } else if (/\.(svg|tsx|ts|css|png|json)$/i.test(word)) {
        tokens.push({ text: word, className: 'text-emerald-300' });
      } else {
        tokens.push({ text: word, className: 'text-zinc-200' });
      }
    } else if (ws) {
      tokens.push({ text: ws });
    } else {
      tokens.push({ text: full });
    }
  }
  return tokens;
}

function tokenizeCss(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(#[0-9a-fA-F]{3,8}\b)|([a-z-]+(?=\s*:))|(\b[a-z-]+(?=\())|(\b\d+(?:\.\d+)?(?:px|rem|em|%|vh|vw|s|ms)?\b)|([{}();:,])|(\s+)|([^\s{}();:,]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(code)) !== null) {
    const [full, comment, str, hex, prop, fn, num, punct, ws, other] = match;
    if (comment) {
      tokens.push({ text: comment, className: 'text-zinc-500 italic' });
    } else if (str) {
      tokens.push({ text: str, className: 'text-emerald-300' });
    } else if (hex) {
      tokens.push({ text: hex, className: 'text-violet-300' });
    } else if (prop) {
      tokens.push({ text: prop, className: 'text-sky-300' });
    } else if (fn) {
      tokens.push({ text: fn, className: 'text-[#FF6B52]' });
    } else if (num) {
      tokens.push({ text: num, className: 'text-violet-300' });
    } else if (punct) {
      tokens.push({ text: punct, className: 'text-zinc-500' });
    } else if (ws) {
      tokens.push({ text: ws });
    } else {
      tokens.push({ text: other ?? full, className: 'text-amber-200' });
    }
  }
  return tokens;
}

function tokenizeTsx(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(<\/?[A-Z][a-zA-Z0-9]*|<\/?[a-z][a-zA-Z0-9-]*|\/>)|(\b[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*[:=](?!=)))|(\b[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\())|(\b\d+(?:\.\d+)?\b)|(\b[a-zA-Z_$][a-zA-Z0-9_$]*\b)|([{}()[\];,.<>:=+\-*/!?|&]+)|(\s+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(code)) !== null) {
    const [full, comment, str, jsxTag, propKey, fnCall, num, ident, punct, ws] = match;
    if (comment) {
      tokens.push({ text: comment, className: 'text-zinc-500 italic' });
    } else if (str) {
      tokens.push({ text: str, className: 'text-emerald-300' });
    } else if (jsxTag) {
      tokens.push({ text: jsxTag, className: 'text-sky-300' });
    } else if (propKey) {
      tokens.push({
        text: propKey,
        className: TS_KEYWORDS.has(propKey) ? 'text-[#FF6B52]' : 'text-amber-200',
      });
    } else if (fnCall) {
      tokens.push({
        text: fnCall,
        className: TS_KEYWORDS.has(fnCall) ? 'text-[#FF6B52]' : 'text-blue-300',
      });
    } else if (num) {
      tokens.push({ text: num, className: 'text-violet-300' });
    } else if (ident) {
      if (TS_KEYWORDS.has(ident)) {
        tokens.push({ text: ident, className: 'text-[#FF6B52]' });
      } else if (/^[A-Z]/.test(ident)) {
        tokens.push({ text: ident, className: 'text-sky-300' });
      } else {
        tokens.push({ text: ident, className: 'text-zinc-100' });
      }
    } else if (punct) {
      tokens.push({ text: punct, className: 'text-zinc-500' });
    } else if (ws) {
      tokens.push({ text: ws });
    } else {
      tokens.push({ text: full });
    }
  }
  return tokens;
}

function highlightCode(code: string, language: string): React.ReactNode[] {
  const lang = language.toLowerCase();
  const tokens =
    lang === 'bash' || lang === 'sh' || lang === 'shell' || lang === 'cli'
      ? tokenizeBash(code)
      : lang === 'css'
        ? tokenizeCss(code)
        : tokenizeTsx(code);

  return tokens.map((tok, i) =>
    tok.className ? (
      <span key={i} className={tok.className}>
        {tok.text}
      </span>
    ) : (
      tok.text
    ),
  );
}

export function CodeBlock({
  code,
  language = 'ts',
  title,
  compact = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  const highlighted = useMemo(
    () => highlightCode(code, language),
    [code, language],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  }, [code]);

  return (
    <div className="bg-[#111111] text-[#F6F5F1]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="font-mono-zine text-[10px] tracking-wider text-zinc-400 uppercase">
          {title ?? language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 font-mono-zine text-[10px] font-medium tracking-wider uppercase transition-colors ${
            copied ? 'text-[#E63218]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        className={`overflow-x-auto font-mono-zine text-xs leading-relaxed text-zinc-200 ${
          compact ? 'p-4' : 'p-5'
        }`}
      >
        <code>{highlighted}</code>
      </pre>
    </div>
  );
}
