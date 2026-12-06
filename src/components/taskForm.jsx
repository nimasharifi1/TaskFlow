import { use, useState } from 'react';
import { ThemeContext } from '../store/ThemeContext';
import { addTask, updateTask } from '../API/tasks';
import { motion } from 'framer-motion';

export default function TaskForm() {
  const {
    isDark,
    setTasks,
    tasks,
    setFormOpen,
    editedTaskId,
    setEditedTaskId,
    currentUser,
    isAuthLoading,
  } = use(ThemeContext);

  const editedTask = tasks.find((task) => task.id === editedTaskId);

  const [titleError, setTitleError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState(() => ({
    title: editedTask?.title ?? '',
    description: editedTask?.description ?? '',
    category: editedTask?.category ?? 'Personal',
    dueDate: editedTask?.dueDate ?? '',
  }));

  function handleCloseForm() {
    setFormOpen(false);
    setEditedTaskId(null);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));

    if (name === 'title' && value.trim()) {
      setTitleError('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isAuthLoading) return;

    if (!formData.title.trim()) {
      setTitleError('Task title is required.');
      return;
    }

    setTitleError('');
    setFormError('');
    setIsSubmitting(true);

    const taskData = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      dueDate: formData.dueDate,
    };

    const existingTask = tasks.find((task) => task.id === editedTaskId);
    const isPersonalTask = existingTask?.userId != null;

    try {
      if (editedTaskId != null) {
        if (currentUser && isPersonalTask) {
          const updatedTask = await updateTask(editedTaskId, taskData);

          setTasks((prev) =>
            prev.map((task) =>
              task.id === editedTaskId
                ? { ...task, ...taskData, ...updatedTask }
                : task,
            ),
          );
        } else {
          // Default tasks and guest tasks are temporary.
          setTasks((prev) =>
            prev.map((task) =>
              task.id === editedTaskId ? { ...task, ...taskData } : task,
            ),
          );
        }
      } else {
        if (currentUser) {
          const newTask = await addTask({
            ...taskData,
            isCompleted: false,
          });

          setTasks((prev) => [...prev, newTask]);
        } else {
          const guestTask = {
            id: `guest-${crypto.randomUUID()}`,
            ...taskData,
            isCompleted: false,
          };

          setTasks((prev) => [...prev, guestTask]);
        }
      }

      handleCloseForm();
    } catch (error) {
      console.error('Failed to save task:', error);
      setFormError('Could not save the task. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-4"
    >
      <div
        className={`my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border p-4 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6 ${
          isDark
            ? 'border-white/10 bg-[#18181d] text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {editedTaskId != null ? 'Edit task' : 'Create a new task'}
            </h2>

            <p
              className={`mt-1 text-sm ${
                isDark ? 'text-zinc-400' : 'text-slate-500'
              }`}
            >
              {editedTaskId != null
                ? 'Update the details of your task.'
                : 'Add something you want to get done.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCloseForm}
            className={`rounded-lg p-2 transition ${
              isDark
                ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`}
            aria-label="Close form"
          >
            ✕
          </button>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              htmlFor="task-title"
              className={`mb-2 block text-sm font-medium ${
                isDark ? 'text-zinc-300' : 'text-slate-700'
              }`}
            >
              Task title
            </label>

            <input
              name="title"
              value={formData.title}
              onChange={handleChange}
              id="task-title"
              type="text"
              placeholder="e.g. Finish project design"
              className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
                isDark
                  ? 'border-white/10 bg-white/4 text-white placeholder:text-zinc-600'
                  : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
              }`}
            />

            {titleError && (
              <p className="mt-2 text-xs font-medium text-red-500">
                {titleError}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="task-description"
              className={`mb-2 block text-sm font-medium ${
                isDark ? 'text-zinc-300' : 'text-slate-700'
              }`}
            >
              Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              id="task-description"
              rows={3}
              placeholder="Add some details about this task..."
              className={`w-full resize-none rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
                isDark
                  ? 'border-white/10 bg-white/4 text-white placeholder:text-zinc-600'
                  : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>

          <div>
            <label
              htmlFor="task-category"
              className={`mb-2 block text-sm font-medium ${
                isDark ? 'text-zinc-300' : 'text-slate-700'
              }`}
            >
              Category
            </label>

            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              id="task-category"
              className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
                isDark
                  ? 'border-white/10 bg-[#222228] text-white'
                  : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <option value="Personal">Personal</option>
              <option value="Work">Work</option>
              <option value="Study">Learning</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-date"
              className={`mb-2 block text-sm font-medium ${
                isDark ? 'text-zinc-300' : 'text-slate-700'
              }`}
            >
              Due date{' '}
              <span className="font-normal text-zinc-500">(optional)</span>
            </label>

            <input
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              id="task-date"
              type="date"
              className={`w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 ${
                isDark
                  ? 'border-white/10 bg-white/4 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-900'
              }`}
            />
          </div>

          {formError && (
            <p role="alert" className="text-sm text-red-500">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={handleCloseForm}
              disabled={isSubmitting}
              className={`rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                isDark
                  ? 'text-zinc-300 hover:bg-white/6'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? 'Saving...'
                : editedTaskId != null
                  ? 'Save changes'
                  : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}
