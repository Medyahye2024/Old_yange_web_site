import React from 'react';
import { Loader2 } from 'lucide-react';

export const inputCls =
  'w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#0A5C36]/40';

export const Field: React.FC<{
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ label, hint, className = '', children }) => (
  <label className={`block ${className}`}>
    <span className="block text-xs font-bold mb-1 text-gray-700 dark:text-slate-200">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-gray-400 mt-1">{hint}</span>}
  </label>
);

export const Card: React.FC<{ title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }> = ({
  title,
  action,
  children,
  className = '',
}) => (
  <section
    className={`bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs ${className}`}
  >
    {(title || action) && (
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4">
        {title && <h2 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">{title}</h2>}
        {action}
      </div>
    )}
    <div className="p-4 sm:p-5">{children}</div>
  </section>
);

type BtnVariant = 'primary' | 'ghost' | 'danger' | 'soft';
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-[#0A5C36] hover:bg-[#074629] text-white',
  ghost: 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-[#0A5C36]',
  danger: 'bg-red-50 dark:bg-red-950/40 text-[#D92D20] hover:bg-red-100',
  soft: 'bg-emerald-50 dark:bg-slate-800 text-[#0A5C36] dark:text-emerald-400 hover:bg-emerald-100',
};

export const Btn: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; busy?: boolean; icon?: React.ReactNode }
> = ({ variant = 'primary', busy, icon, children, className = '', disabled, ...rest }) => (
  <button
    type="button"
    disabled={disabled || busy}
    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${BTN[variant]} ${className}`}
    {...rest}
  >
    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : icon}
    {children}
  </button>
);

export const Badge: React.FC<{ tone?: 'green' | 'red' | 'amber' | 'gray' | 'blue'; children: React.ReactNode }> = ({
  tone = 'gray',
  children,
}) => {
  const tones = {
    green: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    gray: 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300',
    blue: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${tones[tone]}`}>{children}</span>;
};

export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="rounded-2xl border border-dashed border-gray-300 dark:border-slate-700 p-8 text-center text-sm text-gray-500 dark:text-slate-400">
    {children}
  </div>
);

export function toLocalInput(ms?: number | null): string {
  if (!ms) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toDateInput(ms?: number | null): string {
  return ms ? toLocalInput(ms).slice(0, 10) : '';
}
