import { useMemo, useRef, useState } from 'react';
import {
  Bold,
  Code,
  Columns2,
  Eye,
  Heading2,
  Italic,
  Link2,
  List,
  Pencil,
} from 'lucide-react';
import { UiTextarea } from '@/components/ui/UiTextarea';
import { UiTabs, type UiTabOption } from '@/components/ui/UiTabs';
import { renderSafeMarkdown } from '@/lib/markdown';

type EditorMode = 'write' | 'preview' | 'split';

const MODE_TABS: readonly UiTabOption<EditorMode>[] = [
  { value: 'write', label: 'Soạn thảo', icon: <Pencil className="w-3.5 h-3.5" /> },
  { value: 'preview', label: 'Xem trước', icon: <Eye className="w-3.5 h-3.5" /> },
  { value: 'split', label: 'Song song', icon: <Columns2 className="w-3.5 h-3.5" /> },
];

export interface UiMarkdownEditorProps {
  label?: string;
  value: string;
  onValueChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  defaultMode?: EditorMode;
  emptyPreviewText?: string;
}

export function UiMarkdownEditor({
  label,
  value,
  onValueChange,
  placeholder = '## Tiêu đề\n- Nội dung chính...',
  rows = 6,
  defaultMode = 'write',
  emptyPreviewText = 'Chưa có nội dung Markdown để xem trước.',
}: UiMarkdownEditorProps) {
  const [mode, setMode] = useState<EditorMode>(defaultMode);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const renderedHtml = useMemo(() => {
    if (!value.trim()) return '';
    return renderSafeMarkdown(value);
  }, [value]);

  const applyFormat = (before: string, after = '', fallbackText = 'nội dung') => {
    const el = textareaRef.current;
    if (!el) {
      onValueChange(`${value}${value && !value.endsWith('\n') ? '\n' : ''}${before}${fallbackText}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onValueChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const selStart = start + before.length;
      const selEnd = selStart + selected.length;
      el.setSelectionRange(selStart, selEnd);
    });
  };

  const applyLinePrefix = (prefix: string, fallbackText: string) => {
    const el = textareaRef.current;
    if (!el) {
      onValueChange(`${value}${value && !value.endsWith('\n') ? '\n' : ''}${prefix}${fallbackText}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const needsLeadingNewline = start > 0 && value[start - 1] !== '\n';
    const lead = needsLeadingNewline ? '\n' : '';
    const selected = value.slice(start, end) || fallbackText;
    const prefixed = selected
      .split('\n')
      .map((line) => (line.startsWith(prefix) ? line : `${prefix}${line}`))
      .join('\n');
    const next = value.slice(0, start) + lead + prefixed + value.slice(end);
    onValueChange(next);

    requestAnimationFrame(() => {
      el.focus();
      const selStart = start + lead.length + prefix.length;
      const selEnd = start + lead.length + prefixed.length;
      el.setSelectionRange(selStart, selEnd);
    });
  };

  const minHeightPx = Math.max(140, rows * 24);

  return (
    <div className="space-y-1.5">
      {label ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="block font-medium text-[var(--ap-muted)]">{label}</label>
          <span className="text-[11px] text-[var(--ap-muted)]">Hỗ trợ Markdown</span>
        </div>
      ) : null}

      <div className="rounded-xl overflow-hidden border border-[var(--ap-border)] bg-[var(--ap-card)] focus-within:border-[#0071E3] dark:focus-within:border-[#2997FF] transition-colors">
        {/* Toolbar */}
        <div className="px-2.5 py-2 border-b border-[var(--ap-border)] bg-[var(--ap-bg-alt)] flex flex-wrap items-center justify-between gap-2">
          <UiTabs
            aria-label="Chế độ soạn thảo Markdown"
            size="sm"
            value={mode}
            onValueChange={setMode}
            options={MODE_TABS}
          />

          {mode !== 'preview' ? (
            <div className="flex items-center gap-0.5 text-[var(--ap-muted)]">
              <button
                type="button"
                title="Tiêu đề (##)"
                aria-label="Chèn tiêu đề"
                onClick={() => applyLinePrefix('## ', 'Tiêu đề mục')}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)] cursor-pointer transition-colors"
              >
                <Heading2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="In đậm (**text**)"
                aria-label="In đậm"
                onClick={() => applyFormat('**', '**', 'chữ đậm')}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)] cursor-pointer transition-colors"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="In nghiêng (*text*)"
                aria-label="In nghiêng"
                onClick={() => applyFormat('*', '*', 'chữ nghiêng')}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)] cursor-pointer transition-colors"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Mã nguồn (`code`)"
                aria-label="Chèn mã nguồn"
                onClick={() => applyFormat('`', '`', 'code')}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)] cursor-pointer transition-colors"
              >
                <Code className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Danh sách gạch đầu dòng"
                aria-label="Chèn danh sách"
                onClick={() => applyLinePrefix('- ', 'Mục mới')}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)] cursor-pointer transition-colors"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Chèn liên kết"
                aria-label="Chèn liên kết"
                onClick={() => applyFormat('[', '](https://)', 'tên liên kết')}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--ap-card-strong)] hover:text-[var(--ap-text)] cursor-pointer transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Editor / Preview Body */}
        <div
          className={
            mode === 'split'
              ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--ap-border)]'
              : 'block'
          }
        >
          {mode !== 'preview' ? (
            <div className="min-w-0">
              <UiTextarea
                ref={textareaRef}
                rows={rows}
                value={value}
                onValueChange={onValueChange}
                placeholder={placeholder}
                style={{ minHeight: `${minHeightPx}px` }}
                className="!border-0 !rounded-none !bg-transparent focus:!bg-[var(--ap-card-strong)] font-mono text-[13px] leading-relaxed resize-y"
              />
            </div>
          ) : null}

          {mode !== 'write' ? (
            <div
              className="min-w-0 px-3.5 py-3 bg-[var(--ap-bg)] overflow-y-auto"
              style={{
                minHeight: `${minHeightPx}px`,
                maxHeight: mode === 'split' ? '380px' : '460px',
              }}
            >
              {renderedHtml ? (
                <div
                  className="ap-prose text-sm"
                  dangerouslySetInnerHTML={{ __html: renderedHtml }}
                />
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[var(--ap-muted)] py-8">
                  {emptyPreviewText}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
