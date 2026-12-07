import { use, useEffect } from 'react';
import { ThemeContext } from '../store/ThemeContext';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';

const navigation = [
  { icon: '◫', label: 'Overview', view: 'overview' },
  { icon: '▤', label: 'My tasks', view: 'my-tasks' },
  { icon: '◷', label: 'Active', view: 'active' },
  { icon: '✓', label: 'Completed', view: 'completed' },
];

export default function Sidebar() {
  const { isDark, setActiveView, activeView, tasks } = use(ThemeContext);

  const completedTasks = tasks.filter((task) => task.isCompleted).length;

  const weeklyProgress =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const spaces = [
    {
      color: 'bg-violet-500',
      label: 'Personal',
      count: tasks.filter((task) => task.category === 'Personal').length,
      view: 'personal',
    },
    {
      color: 'bg-sky-500',
      label: 'Learning',
      count: tasks.filter((task) => task.category === 'Learning').length,
      view: 'learning',
    },
    {
      color: 'bg-emerald-500',
      label: 'Project',
      count: tasks.filter((task) => task.category === 'Project').length,
      view: 'project',
    },
  ];

  const count = useMotionValue(0);
  const rounded = useTransform(count, (value) => Math.round(value));

  useEffect(() => {
    const controls = animate(count, weeklyProgress, {
      duration: 0.4,
      ease: 'easeOut',
    });

    return () => controls.stop();
  }, [weeklyProgress, count]);

  return (
    <aside
      className={`flex min-w-0  w-full flex-col border-b px-3 py-3 transition-colors sm:px-4 sm:py-4 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:min-h-[calc(100vh-4rem)] lg:border-b-0 lg:border-r lg:px-5 lg:py-7 ${
        isDark
          ? 'border-white/[0.07] bg-[#131419]'
          : 'border-slate-200 bg-slate-100/80'
      }`}
    >
      <p
        className={`mb-3 hidden px-3 text-[10px] font-bold tracking-[0.2em] lg:block ${isDark ? 'text-zinc-600' : 'text-slate-400'}`}
      >
        WORKSPACE
      </p>

      <nav className="flex gap-1.5 overflow-x-auto lg:flex-col lg:shrink-0 lg:overflow-visible">
        {navigation.map((item) => (
          <button
            onClick={() => {
              setActiveView(item.view);

              document.getElementById('tasks-section')?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
              });
            }}
            key={item.label}
            type="button"
            className={`flex min-h-11 min-w-0 w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition sm:gap-3 sm:px-3.5 sm:text-[13px] lg:py-3 ${
              activeView === item.view
                ? isDark
                  ? 'border-violet-400/15 bg-violet-500/12 font-semibold text-violet-200'
                  : 'border-violet-200 bg-violet-100 font-semibold text-violet-800'
                : isDark
                  ? 'border-transparent text-zinc-500 hover:bg-white/4 hover:text-zinc-200'
                  : 'border-transparent text-slate-500 hover:bg-white hover:text-slate-900'
            }`}
          >
            <span className="w-5 text-center text-base">{item.icon}</span>
            {item.label}
            {item.active && (
              <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-violet-500 lg:block" />
            )}
          </button>
        ))}
      </nav>

      <div className="mt-8 hidden lg:block">
        <div className="mb-3 flex items-center justify-between px-3">
          <p
            className={`text-[10px] font-bold tracking-[0.2em] ${isDark ? 'text-zinc-600' : 'text-slate-400'}`}
          >
            YOUR SPACES
          </p>
          <button
            type="button"
            aria-label="Add space"
            className="text-lg text-violet-500"
          >
            +
          </button>
        </div>

        <div className="space-y-1">
          {spaces.map((space) => (
            <button
              onClick={() => {
                setActiveView(space.view);

                document.getElementById('tasks-section')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              key={space.label}
              type="button"
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] transition ${
                isDark
                  ? 'text-zinc-500 hover:bg-white/4 hover:text-zinc-200'
                  : 'text-slate-500 hover:bg-white hover:text-slate-900'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${space.color}`} />
              {space.label}
              <span
                className={`ml-auto font-mono text-[10px] ${isDark ? 'text-zinc-700' : 'text-slate-400'}`}
              >
                {String(space.count).padStart(2, '0')}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div
        className={`mt-auto hidden rounded-2xl border p-4 lg:mt-12 lg:block ${
          isDark
            ? 'border-white/[0.07] bg-violet-500/6'
            : 'border-violet-200 bg-white'
        }`}
      >
        <div className="grid h-8 w-8 place-items-center rounded-lg border border-violet-500/20 bg-violet-500/10 text-violet-500">
          ✳
        </div>
        <p
          className={`mt-4 text-xs font-semibold ${isDark ? 'text-zinc-200' : 'text-slate-800'}`}
        >
          Keep your momentum.
        </p>
        <p
          className={`mt-2 text-[11px] leading-5 ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}
        >
          Small steps compound into remarkable things.
        </p>
        <div
          className={`mt-4 h-1 overflow-hidden rounded-full ${isDark ? 'bg-white/[0.07]' : 'bg-slate-100'}`}
        >
          <div
            className="h-full rounded-full bg-violet-500 transition-all duration-500"
            style={{ width: `${weeklyProgress}%` }}
          />
        </div>
        <p
          className={`mt-2 text-[10px] ${isDark ? 'text-zinc-600' : 'text-slate-400'}`}
        >
          Your week is <motion.span>{rounded}</motion.span>% complete
        </p>
      </div>
    </aside>
  );
}
