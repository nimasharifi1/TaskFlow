import { use } from 'react';
import { ThemeContext } from '../store/ThemeContext';

export default function Footer() {
  const { isDark } = use(ThemeContext);

  return (
    <footer
      className={`mt-12 flex flex-col gap-2 border-t pt-5 text-[10px] sm:flex-row sm:items-center sm:justify-between ${
        isDark
          ? 'border-white/6 text-zinc-700'
          : 'border-slate-200 text-slate-400'
      }`}
    >
      <span>BUILT WITH React.</span>
      <span>TASKFLOW © 2026</span>
    </footer>
  );
}
