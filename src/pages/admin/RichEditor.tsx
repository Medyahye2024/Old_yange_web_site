import React, { useEffect, useRef } from 'react';
import { Bold, Heading2, Italic, Link2, List, Undo2 } from 'lucide-react';

/** Minimal visual editor (no HTML knowledge needed). Emits HTML; the site sanitizes it on display. */
export const RichEditor: React.FC<{ value: string; onChange: (html: string) => void }> = ({ value, onChange }) => {
  const ref = useRef<HTMLDivElement>(null);

  // Only push external changes into the DOM (avoids moving the caret while typing)
  useEffect(() => {
    const el = ref.current;
    if (el && el.innerHTML !== value) el.innerHTML = value;
  }, [value]);

  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    onChange(ref.current?.innerHTML || '');
  };

  const tool = (label: string, icon: React.ReactNode, onClick: () => void) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 cursor-pointer"
    >
      {icon}
    </button>
  );

  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-800">
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-gray-100 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
        {tool('عريض', <Bold className="w-4 h-4" />, () => exec('bold'))}
        {tool('مائل', <Italic className="w-4 h-4" />, () => exec('italic'))}
        {tool('عنوان فرعي', <Heading2 className="w-4 h-4" />, () => exec('formatBlock', 'h2'))}
        {tool('قائمة', <List className="w-4 h-4" />, () => exec('insertUnorderedList'))}
        {tool('رابط', <Link2 className="w-4 h-4" />, () => {
          const url = window.prompt('الصق الرابط (https://...)');
          if (url && /^https?:\/\//.test(url)) exec('createLink', url);
        })}
        {tool('تراجع', <Undo2 className="w-4 h-4" />, () => exec('undo'))}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        dir="rtl"
        onInput={() => onChange(ref.current?.innerHTML || '')}
        onPaste={(e) => {
          // paste as plain text to keep the article clean
          e.preventDefault();
          const text = e.clipboardData.getData('text/plain');
          document.execCommand('insertText', false, text);
        }}
        className="min-h-[220px] max-h-[460px] overflow-y-auto px-3.5 py-3 text-sm leading-loose focus:outline-none [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:my-2 [&_ul]:list-disc [&_ul]:ps-6 [&_a]:text-[#0A5C36] [&_a]:underline"
      />
    </div>
  );
};
