import db from './database.js';

const initialTasks = [
  {
    id: 1,
    title: 'Finish the React fundamentals',
    description: 'Review component composition and props.',
    category: 'Learning',
    dueDate: '2026-10-22',
    isCompleted: false,
  },
  {
    id: 2,
    title: 'Plan the week ahead',
    description: 'Choose three priorities for the week.',
    category: 'Personal',
    dueDate: '',
    isCompleted: true,
  },
  {
    id: 3,
    title: 'Build the TaskFlow interface',
    description: 'Create the initial layout and task list.',
    category: 'Project',
    dueDate: '',
    isCompleted: false,
  },
  {
    id: 4,
    title: 'Practice React custom hooks',
    description:
      'Build a reusable hook and understand how to manage state and effects.',
    category: 'Learning',
    dueDate: '2026-10-23',
    isCompleted: false,
  },
  {
    id: 5,
    title: 'Improve TaskFlow dashboard',
    description:
      'Polish the task statistics, empty states, and responsive layout.',
    category: 'Project',
    dueDate: '',
    isCompleted: true,
  },
  {
    id: 6,
    title: 'Review JavaScript fundamentals',
    description:
      'Practice array methods, destructuring, and modern JavaScript syntax.',
    category: 'Learning',
    dueDate: '2026-10-24',
    isCompleted: false,
  },
  {
    id: 7,
    title: 'Plan the backend structure',
    description:
      'Outline the Express routes and SQLite database schema for TaskFlow.',
    category: 'Project',
    dueDate: '2026-10-25',
    isCompleted: false,
  },
];

const insertTask = db.prepare(`
  INSERT INTO tasks
    (title, description, category, dueDate, isCompleted)
  SELECT
    @title, @description, @category, @dueDate, @isCompleted
  WHERE NOT EXISTS (
    SELECT 1 FROM tasks
    WHERE userId IS NULL AND title = @title
  )
`);

const seedTasks = db.transaction((tasks) => {
  let inserted = 0;

  for (const task of tasks) {
    const result = insertTask.run({
      ...task,
      isCompleted: task.isCompleted ? 1 : 0,
    });

    inserted += result.changes;
  }

  return inserted;
});

try {
  const inserted = seedTasks(initialTasks);
  const total = db.prepare('SELECT COUNT(*) AS count FROM tasks').get();

  console.log(`Seed complete: ${inserted} tasks added.`);
  console.log(`Total tasks in database: ${total.count}.`);
} finally {
  db.close();
}
