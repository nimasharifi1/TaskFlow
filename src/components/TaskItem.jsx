import { use, useState } from 'react';
import { ThemeContext } from '../store/ThemeContext';
import { deleteTask, updateTask } from '../API/tasks';
import { motion } from 'framer-motion';

export default function TaskItem({ task }) {
  const { isDark, setTasks, tasks, setFormOpen, setEditedTaskId, currentUser } =
    use(ThemeContext);

  const [menuOpen, setMenuOpen] = useState(false);

  function handleEditTask() {
    setFormOpen(true);
    setEditedTaskId(task.id);
  }

  async function handleDeleteTask(id) {
    const taskToDelete = tasks.find((task) => task.id === id);
    if (!taskToDelete) return;

    if (currentUser && taskToDelete.userId != null) {
      try {
        await deleteTask(id);
      } catch (error) {
        console.error('Failed to delete task:', error);
        return;
      }
    }

    setTasks((prev) => prev.filter((task) => task.id !== id));
  }
  function handleToggleMenu() {
    setMenuOpen((prev) => !prev);
  }

  async function handleToggle(id) {
    const currentTask = tasks.find((task) => task.id === id);
    if (!currentTask) return;

    const updatedCompletion = !currentTask.isCompleted;

    if (currentUser && currentTask.userId != null) {
      try {
        await updateTask(id, { isCompleted: updatedCompletion });
      } catch (error) {
        console.error('Failed to update task:', error);
        return;
      }
    }

    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, isCompleted: updatedCompletion } : task,
      ),
    );
  }

  return (
    <motion.article
      exit={{
        opacity: 0,
        transition: { duration: 0.2 },
      }}
      className={`group flex min-w-0 items-center gap-2 rounded-xl border p-3 transition duration-200 sm:gap-4 sm:p-4 ${
        isDark
          ? 'border-white/[0.07] bg-[#191a21] hover:border-violet-400/25 hover:bg-[#1d1e27]'
          : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow-md hover:shadow-slate-900/4'
      }`}
    >
      <button
        onClick={() => handleToggle(task.id)}
        type="button"
        aria-label={
          task.isCompleted ? 'Mark task incomplete' : 'Mark task complete'
        }
        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border transition ${
          task.isCompleted
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : isDark
              ? 'border-zinc-600 text-transparent hover:border-violet-400 hover:bg-violet-400/10'
              : 'border-slate-300 text-transparent hover:border-violet-500 hover:bg-violet-50'
        }`}
      >
        {task.isCompleted && (
          <svg
            className="h-3 w-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m5 12 4 4L19 6"
            />
          </svg>
        )}
      </button>

      <motion.div
        exit={{ y: -40, opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="min-w-0 flex-1"
      >
        <h3
          className={`wrap-break-word text-[13px] font-medium leading-5 ${
            task.isCompleted
              ? isDark
                ? 'text-zinc-600 line-through'
                : 'text-slate-400 line-through'
              : isDark
                ? 'text-zinc-200'
                : 'text-slate-800'
          }`}
        >
          {task.title}
        </h3>
        <p
          className={`mt-1 wrap-break-word text-[11px] leading-5 ${isDark ? 'text-zinc-500' : 'text-slate-500'}`}
        >
          {task.description}
        </p>
        {task.dueDate && (
          <p
            className={`mt-1 text-[11px] ${
              isDark ? 'text-zinc-500' : 'text-slate-400'
            }`}
          >
            Due: {task.dueDate}
          </p>
        )}
      </motion.div>

      <span
        className={`ml-auto max-w-[76px] shrink-0 truncate rounded-md border px-2 py-1 text-[10px] font-medium transition-transform duration-200 sm:max-w-none sm:px-2.5 sm:text-xs sm:group-hover:-translate-x-1 ${
          isDark
            ? 'border-white/[0.07] bg-white/2.5 text-zinc-500'
            : 'border-slate-200 bg-slate-50 text-slate-500'
        }`}
      >
        {task.category}
      </span>
      <div className="relative shrink-0">
        <motion.button
          whileHover={{ scale: 1.3 }}
          onClick={handleToggleMenu}
          type="button"
          aria-label={`More options for ${task.title}`}
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-lg leading-none transition opacity-100 duration-200 sm:opacity-0 sm:group-hover:opacity-100 ${
            isDark
              ? 'text-zinc-600 hover:bg-white/6 hover:text-zinc-200'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
          }`}
        >
          ···
        </motion.button>

        {menuOpen && (
          <div
            className={`absolute right-0 top-full z-20 mt-2 w-40 overflow-hidden rounded-xl border p-1 shadow-xl ${
              isDark
                ? 'border-white/10 bg-[#202127] text-zinc-200'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                handleEditTask();
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                isDark ? 'hover:bg-white/5' : 'hover:bg-slate-100'
              }`}
            >
              <span aria-hidden="true">✎</span>
              Edit task
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                handleDeleteTask(task.id);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-500 transition hover:bg-red-500/10"
            >
              <span aria-hidden="true">⌫</span>
              Delete task
            </motion.button>
          </div>
        )}
      </div>
    </motion.article>
  );
}
