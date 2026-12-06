import { use, useEffect } from 'react';
import TaskForm from './taskForm';
import { ThemeContext } from '../store/ThemeContext';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  animate,
} from 'framer-motion';

export default function MainSections() {
  const { isDark, toggleForm, isFormOpen, tasks, activeView } =
    use(ThemeContext);

  const openTasks = tasks.filter((task) => !task.isCompleted).length;

  const completedTasks = tasks.filter((task) => task.isCompleted).length;

  const progress =
    tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const stats = [
    {
      label: 'OPEN TASKS',
      value: String(openTasks).padStart(2, '0'),
      note: `${openTasks} task${openTasks === 1 ? '' : 's'} remaining`,
      icon: '↗',
    },
    {
      label: 'COMPLETED',
      value: String(completedTasks).padStart(2, '0'),
      note: 'You’re building momentum',
      icon: '✓',
    },
    {
      label: 'TASK PROGRESS',
      value: `${progress}% complete`,
      note: `${completedTasks} of ${tasks.length} tasks completed`,
      icon: '◷',
    },
  ];

  const count = useMotionValue(0);
  const rounded = useTransform(count, (value) => Math.round(value));

  useEffect(() => {
    const controls = animate(count, progress, {
      duration: 0.4,
      ease: 'easeOut',
    });

    return () => controls.stop();
  }, [progress, count]);

  return (
    <main>
      {' '}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div
            className={`mb-4 flex items-center gap-2 text-[10px] font-semibold tracking-[0.18em] ${isDark ? 'text-zinc-600' : 'text-slate-400'}`}
          >
            <span>WORKSPACE</span>
            <span>/</span>
            <span className="text-violet-500">{activeView.toUpperCase()}</span>
          </div>

          <h1
            className={`font-[Manrope,sans-serif] text-3xl font-bold leading-tight tracking-tighter sm:text-4xl ${isDark ? 'text-white' : 'text-slate-900'}`}
          >
            Make room for
            <br />
            <span className={isDark ? 'text-zinc-500' : 'text-slate-400'}>
              what matters.
            </span>
          </h1>

          <p
            className={`mt-3 text-xs leading-6 sm:text-sm ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}
          >
            A little progress, made consistently.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleForm}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:-translate-y-0.5 hover:bg-violet-500 sm:self-auto"
        >
          <span className="text-base">+</span>
          New task
        </button>
        <AnimatePresence>{isFormOpen && <TaskForm />}</AnimatePresence>
      </section>
      <section className="mt-7 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat, index) => (
          <article
            key={stat.label}
            className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
              isDark
                ? 'border-white/[0.07] bg-[#191a21] hover:border-white/12'
                : 'border-slate-200 bg-white shadow-sm hover:border-violet-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <p
                className={`text-[9px] font-bold tracking-[0.16em] ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}
              >
                {stat.label}
              </p>

              <span
                className={`grid h-8 w-8 place-items-center rounded-lg border text-sm ${
                  index === 0
                    ? 'border-violet-400/15 bg-violet-500/10 text-violet-500'
                    : index === 1
                      ? 'border-emerald-400/15 bg-emerald-500/10 text-emerald-500'
                      : 'border-sky-400/15 bg-sky-500/10 text-sky-500'
                }`}
              >
                {stat.icon}
              </span>
            </div>

            <motion.p
              animate={{ scale: [1, 1.02, 1] }}
              key={stat.value}
              className={`mt-4 font-[Manrope,sans-serif] text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}
            >
              {index === 2 ? (
                <>
                  <motion.span>{rounded}</motion.span>% complete
                </>
              ) : (
                stat.value
              )}
            </motion.p>

            <p
              className={`mt-1.5 text-[11px] ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}
            >
              {stat.note}
            </p>

            {index === 2 && (
              <div
                className={`mt-3 h-1 overflow-hidden rounded-full ${isDark ? 'bg-white/[0.07]' : 'bg-slate-100'}`}
              >
                <motion.div
                  className="h-full rounded-full bg-linear-to-r from-violet-600 to-indigo-400 transition-all duration-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{
                    type: 'tween',
                    duration: 0.12,
                    ease: 'easeOut',
                  }}
                />
              </div>
            )}
          </article>
        ))}
      </section>
    </main>
  );
}
