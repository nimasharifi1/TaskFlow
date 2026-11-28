import { useEffect, useState } from 'react';
import { ThemeContext } from './ThemeContext';
import { getCurrentUser } from '../API/auth';

import getTasks from '../API/tasks';

export default function ThemeContextProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [activeView, setActiveView] = useState('overview');
  const [editedTaskId, setEditedTaskId] = useState(null);
  const [isFormOpen, setFormOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [isDark, setIsDark] = useState(() => {
    const savedItem = localStorage.getItem('theme');
    return savedItem !== 'light';
  });

  useEffect(() => {
    async function checkAuth() {
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch (error) {
        console.error('Failed to check authentication:', error);
      } finally {
        setIsAuthLoading(false);
      }
    }

    checkAuth();
  }, []);

  useEffect(() => {
    async function getTheTasks() {
      try {
        const initialTasks = await getTasks();
        setTasks(initialTasks);
      } catch (error) {
        console.error('Failed to fetch tasks:', error);
      }
    }

    getTheTasks();
  }, []);

  useEffect(() => {
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  function toggleForm() {
    setFormOpen(true);
  }

  function toggleTheme() {
    setIsDark((previousTheme) => !previousTheme);
  }

  const ctxValue = {
    currentUser,
    setCurrentUser,
    isAuthLoading,
    activeView,
    setActiveView,
    editedTaskId,
    setEditedTaskId,
    setFormOpen,
    isFormOpen,
    toggleForm,
    toggleTheme,
    isDark,
    tasks,
    setTasks,
  };

  return (
    <ThemeContext.Provider value={ctxValue}>{children}</ThemeContext.Provider>
  );
}
