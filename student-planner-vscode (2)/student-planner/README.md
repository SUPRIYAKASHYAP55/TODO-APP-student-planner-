# Coursework — Student Planner

A student task/to-do manager with a "binder & index card" visual theme.
Built with HTML, CSS (Bootstrap 5) and vanilla JavaScript. Data is saved
in the browser's `localStorage`, so your tasks persist between sessions
with no server required.

## Project structure

```
student-planner/
├── index.html      # Page markup
├── css/
│   └── style.css   # All custom styling (on top of Bootstrap)
├── js/
│   └── script.js   # App logic: tasks, subjects, filters, localStorage
└── README.md
```

## How to run in VS Code

1. Unzip this folder and open it in VS Code (File -> Open Folder...).
2. Install the **Live Server** extension (by Ritwick Dey) if you don't
   have it -- Extensions panel -> search "Live Server" -> Install.
3. Right-click index.html in the file explorer and choose
   "Open with Live Server".
4. The app opens in your browser at http://127.0.0.1:5500 (or similar)
   and auto-reloads whenever you edit a file.

**No Live Server?** You can also just double-click index.html to open
it directly in a browser -- everything (including localStorage) still
works, since there's no backend to run.

## Features

- Add, edit, delete tasks (title, subject, due date, priority, notes)
- Mark tasks complete
- Filter by All / Today / Upcoming / Overdue / Completed
- Filter by subject (click a subject tab in the sidebar)
- Search by title/notes, sort by date or priority
- Add custom subjects with their own tab color
- Live stats: total, pending, overdue, completed
- Fully responsive layout

## Customizing

- Colors, fonts and spacing are defined as CSS variables at the top of
  css/style.css (:root { ... }) -- change those to re-theme the app.
- Sample starter tasks/subjects are seeded in js/script.js the first
  time the app runs (look for the subjects and tasks arrays).
