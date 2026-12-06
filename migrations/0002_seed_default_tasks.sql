INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Finish the React fundamentals', 'Review component composition and props.', 'Learning', '2026-10-22', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Finish the React fundamentals');

INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Plan the week ahead', 'Choose three priorities for the week.', 'Personal', '', 1, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Plan the week ahead');

INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Build the TaskFlow interface', 'Create the initial layout and task list.', 'Project', '', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Build the TaskFlow interface');

INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Practice React custom hooks', 'Build a reusable hook and understand how to manage state and effects.', 'Learning', '2026-10-23', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Practice React custom hooks');

INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Improve TaskFlow dashboard', 'Polish the task statistics, empty states, and responsive layout.', 'Project', '', 1, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Improve TaskFlow dashboard');

INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Review JavaScript fundamentals', 'Practice array methods, destructuring, and modern JavaScript syntax.', 'Learning', '2026-10-24', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Review JavaScript fundamentals');

INSERT INTO tasks (title, description, category, dueDate, isCompleted, userId)
SELECT 'Plan the backend structure', 'Outline the Express routes and SQLite database schema for TaskFlow.', 'Project', '2026-10-25', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM tasks WHERE userId IS NULL AND title = 'Plan the backend structure');