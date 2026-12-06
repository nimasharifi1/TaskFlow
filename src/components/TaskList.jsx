import { use, useState } from 'react';

import TaskItem from './TaskItem';
import { ThemeContext } from '../store/ThemeContext';
import { AnimatePresence, motion } from 'framer-motion';

export default function TaskList() {
  const { isDark, tasks, toggleForm, activeView } = use(ThemeContext);

  const [search, setSearch] = useState('');

  function getViewTitle() {
    switch (activeView) {
      case 'overview':
        return 'Today’s focus';
      case 'my-tasks':
        return 'My Tasks';
      case 'active':
        return 'Active Tasks';
      case 'completed':
        return 'Completed Tasks';
      case 'personal':
        return 'Personal Tasks';
      case 'learning':
        return 'Learning Tasks';
      case 'project':
        return 'Project Tasks';
      default:
        return 'Today’s focus';
    }
  }

  function getTasksForView() {
    switch (activeView) {
      case 'overview':
        return tasks;

      case 'completed':
        return tasks.filter((task) => task.isCompleted === true);

      case 'my-tasks':
        return tasks;

      case 'active':
        return tasks.filter((task) => task.isCompleted === false);

      case 'personal':
        return tasks.filter((task) => task.category === 'Personal');
      case 'learning':
        return tasks.filter((task) => task.category === 'Learning');
      case 'project':
        return tasks.filter((task) => task.category === 'Project');
    }
  }
  const filteredTasks = getTasksForView().filter((task) =>
    task.title.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <section className="min-w-0" id="tasks-section">
      <input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        type="text"
        placeholder="Search tasks..."
        className={`mb-4 w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-400 ${
          isDark
            ? 'border-white/10 bg-white/[0.035] text-zinc-100 placeholder:text-zinc-500'
            : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
        }`}
      />
      <div className="mb-4 flex items-end justify-between gap-2">
        <div>
          <p
            className={`text-[10px] font-bold tracking-[0.18em] ${isDark ? 'text-zinc-600' : 'text-slate-400'}`}
          >
            YOUR LIST
          </p>
          <h2
            className={`mt-1.5 text-base font-semibold tracking-tight sm:text-lg ${isDark ? 'text-zinc-100' : 'text-slate-900'}`}
          >
            {getViewTitle()}
          </h2>
        </div>

        <span
          className={`shrink-0 rounded-lg border px-2 py-1.5 text-[11px] sm:px-2.5 sm:text-xs ${
            isDark
              ? 'border-white/8 bg-white/2.5 text-zinc-500'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          {filteredTasks.length} tasks
        </span>
      </div>
      <div className="space-y-2.5">
        <AnimatePresence mode="popLayout">
          {filteredTasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </AnimatePresence>

        {filteredTasks.length === 0 && (
          <motion.p
            key={search.trim() ? 'search-empty' : 'tasks-empty'}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut', delay: 0.2 }}
            className={`py-8 text-center text-sm ${
              isDark ? 'text-zinc-500' : 'text-slate-500'
            }`}
          >
            {search.trim()
              ? 'No tasks match your search.'
              : 'No tasks here yet.'}
          </motion.p>
        )}
      </div>

      <button
        onClick={toggleForm}
        type="button"
        className={`mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-sm font-medium transition ${
          isDark
            ? 'border-white/12 text-zinc-500 hover:border-violet-400/40 hover:bg-violet-400/4 hover:text-violet-300'
            : 'border-slate-300 text-slate-500 hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700'
        }`}
      >
        <span className="text-base">+</span>
        Add a task
      </button>
    </section>
  );
}
