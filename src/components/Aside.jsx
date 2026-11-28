import { use } from 'react';
import { ThemeContext } from '../store/ThemeContext';

export default function Aside() {
  const { isDark } = use(ThemeContext);
  return (
    <aside
      className={`overflow-hidden rounded-2xl border p-5 xl:mt-10 ${
        isDark
          ? 'border-violet-400/15 bg-linear-to-br from-violet-500/9 to-[#191a21]'
          : 'border-violet-200 bg-linear-to-br from-violet-100 to-white'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-bold tracking-[0.18em] text-violet-500">
          A MOMENT TO RESET
        </span>
        <span className="text-lg text-violet-500">✳</span>
      </div>

      <p
        className={`mt-5 font-[Manrope,sans-serif] text-lg font-semibold leading-7 tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}
      >
        Progress over perfection.
      </p>

      <p
        className={`mt-2 text-xs leading-6 ${isDark ? 'text-zinc-500' : 'text-slate-600'}`}
      >
        You don’t need a perfect day to make meaningful progress. Start with one
        thing, and let momentum do the rest.
      </p>

      <div
        className={`mt-5 border-t pt-4 ${isDark ? 'border-white/8' : 'border-slate-200'}`}
      >
        <span
          className={`text-[10px] ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}
        >
          Focus on the next step
        </span>
      </div>
    </aside>
  );
}
