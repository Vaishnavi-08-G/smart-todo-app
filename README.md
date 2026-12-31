# Smart Todo

A modern, responsive productivity dashboard and Todo List web application built with **HTML**, **CSS**, **Vanilla JavaScript**, and **LocalStorage**.

## Features

- **Productivity Dashboard**: Dynamic welcome banner with a time-of-day greeting, contextual summary, SVG completion ring, and KPI stat cards (`Total Tasks`, `Pending`, `Completed`, `Completion Rate`).
- **Sidebar Navigation**: Filter by **All Tasks**, **Pending Tasks**, **Completed Tasks**, **Due Today**, **Overdue**, and clickable **Pending Priorities** (`High`, `Medium`, `Low`) with live count badges and proportion bars.
- **Full Task Management**:
  - Quick Create inline bar and full Add/Edit Task modal
  - Completion checkboxes with smooth visual feedback
  - High / Medium / Low priorities with color-coded labels and accent rails
  - Due dates with quick presets (`Today`, `Tomorrow`, `+7 Days`, `Clear`) and overdue highlighting
  - Delete tasks with **Undo** toast notifications
  - **Clear Completed** button with Undo support
- **Search, Filters & Sorting**: Live search across titles and descriptions (press `/` to focus, `Esc` to clear), filter by priority and due date, and sort by Newest, Due Date, Priority, or Title.
- **Persistent LocalStorage**: All task data is saved automatically in the browser (`smart_todo_tasks_v1`) and restored across refreshes. All statistics are computed dynamically from actual tasks.
- **Responsive Light Theme**: Clean card-based layout, rounded corners, inline SVG icons, smooth transitions, keyboard shortcuts (`/` and `Escape`), and a slide-out sidebar drawer on tablet/mobile.

## Project Structure

```text
smart-todo-app/
├── index.html   # App layout, sidebar, dashboard cards, task modal
├── style.css    # Light theme design system, components, responsive rules
├── script.js    # State management, CRUD, filters, stats, LocalStorage
└── README.md    # Project documentation
```

## Getting Started

No build step or dependencies are required.

1. Clone this repository:
   ```bash
   git clone https://github.com/<your-username>/smart-todo-app.git
   cd smart-todo-app
   ```
2. Open `index.html` directly in your browser, **or** serve it locally:
   ```bash
   npx serve .
   ```

## Keyboard Shortcuts

- `/` — Focus the search bar
- `Esc` — Close the open modal, close the mobile sidebar drawer, or clear the search input

## License

MIT
