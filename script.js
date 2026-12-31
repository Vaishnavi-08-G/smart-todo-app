/* ==========================================================================
   Smart Todo — Application Logic (Vanilla JavaScript + LocalStorage)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "smart_todo_tasks_v1";
  const PRIORITY_ORDER = { high: 3, medium: 2, low: 1 };
  const RING_CIRCUMFERENCE = 2 * Math.PI * 35; // r = 35 in welcome SVG ring
  const VIEW_TITLES = {
    all: "All Tasks",
    pending: "Pending Tasks",
    completed: "Completed Tasks",
    today: "Due Today",
    overdue: "Overdue Tasks",
  };
  const SECTION_HEADINGS = {
    all: "All Workspace Tasks",
    pending: "Tasks In Progress",
    completed: "Completed Archive",
    today: "Scheduled For Today",
    overdue: "Needs Attention",
  };

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  const state = {
    tasks: [],
    view: "all",
    search: "",
    priorityFilter: "all",
    dueFilter: "all",
    sort: "newest",
  };

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */
  const el = {
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebarBackdrop"),
    sidebarCloseBtn: document.getElementById("sidebarCloseBtn"),
    menuToggleBtn: document.getElementById("menuToggleBtn"),
    sidebarAddBtn: document.getElementById("sidebarAddBtn"),
    headerAddBtn: document.getElementById("headerAddBtn"),
    clearCompletedBtn: document.getElementById("clearCompletedBtn"),

    pageTitle: document.getElementById("pageTitle"),
    currentDateText: document.getElementById("currentDateText"),
    welcomeGreeting: document.getElementById("welcomeGreeting"),
    welcomeSummary: document.getElementById("welcomeSummary"),
    welcomeRingProgress: document.getElementById("welcomeRingProgress"),
    welcomeRingValue: document.getElementById("welcomeRingValue"),
    welcomeDueToday: document.getElementById("welcomeDueToday"),
    welcomeHighPriority: document.getElementById("welcomeHighPriority"),
    taskSectionHeading: document.getElementById("taskSectionHeading"),

    // Nav items & badges
    navItems: document.querySelectorAll(".nav-item[data-view]"),
    quickPriorityBtns: document.querySelectorAll("[data-quick-priority]"),
    navCountAll: document.getElementById("navCountAll"),
    navCountPending: document.getElementById("navCountPending"),
    navCountCompleted: document.getElementById("navCountCompleted"),
    navCountToday: document.getElementById("navCountToday"),
    navCountOverdue: document.getElementById("navCountOverdue"),
    sidebarHighCount: document.getElementById("sidebarHighCount"),
    sidebarMediumCount: document.getElementById("sidebarMediumCount"),
    sidebarLowCount: document.getElementById("sidebarLowCount"),
    sidebarHighBar: document.getElementById("sidebarHighBar"),
    sidebarMediumBar: document.getElementById("sidebarMediumBar"),
    sidebarLowBar: document.getElementById("sidebarLowBar"),

    // Stats
    statTotal: document.getElementById("statTotal"),
    statTotalMeta: document.getElementById("statTotalMeta"),
    statPending: document.getElementById("statPending"),
    statPendingMeta: document.getElementById("statPendingMeta"),
    statCompleted: document.getElementById("statCompleted"),
    statCompletedMeta: document.getElementById("statCompletedMeta"),
    statRate: document.getElementById("statRate"),
    statRateLabel: document.getElementById("statRateLabel"),
    progressFill: document.getElementById("progressFill"),
    completionProgressBar: document.getElementById("completionProgressBar"),

    // Quick add
    quickAddForm: document.getElementById("quickAddForm"),
    quickTitleInput: document.getElementById("quickTitleInput"),
    quickPrioritySelect: document.getElementById("quickPrioritySelect"),
    quickDueDateInput: document.getElementById("quickDueDateInput"),

    // Search & Filters
    searchBox: document.querySelector(".search-box"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    priorityFilter: document.getElementById("priorityFilter"),
    dueFilter: document.getElementById("dueFilter"),
    sortSelect: document.getElementById("sortSelect"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),

    // Task list
    resultsCountText: document.getElementById("resultsCountText"),
    activeFilterChip: document.getElementById("activeFilterChip"),
    taskList: document.getElementById("taskList"),
    emptyState: document.getElementById("emptyState"),
    emptyStateTitle: document.getElementById("emptyStateTitle"),
    emptyStateText: document.getElementById("emptyStateText"),
    emptyStateBtn: document.getElementById("emptyStateBtn"),
    emptyStateBtnLabel: document.getElementById("emptyStateBtnLabel"),

    // Modal
    taskModalBackdrop: document.getElementById("taskModalBackdrop"),
    modalTitle: document.getElementById("modalTitle"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    modalCancelBtn: document.getElementById("modalCancelBtn"),
    modalSubmitBtn: document.getElementById("modalSubmitBtn"),
    taskForm: document.getElementById("taskForm"),
    taskIdInput: document.getElementById("taskIdInput"),
    taskTitleInput: document.getElementById("taskTitleInput"),
    taskDescInput: document.getElementById("taskDescInput"),
    descCharCount: document.getElementById("descCharCount"),
    taskDueDateInput: document.getElementById("taskDueDateInput"),
    titleError: document.getElementById("titleError"),
    datePresetBtns: document.querySelectorAll("[data-date-preset]"),

    // Toasts
    toastRegion: document.getElementById("toastRegion"),
  };

  /* ------------------------------------------------------------------------
     Date Utilities (Local timezone safe YYYY-MM-DD)
     ------------------------------------------------------------------------ */
  function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getOffsetISODate(dayOffset) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + dayOffset);
    return toISODate(d);
  }

  function parseISODate(isoString) {
    if (typeof isoString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoString)) return null;
    const [year, month, day] = isoString.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);
    if (
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return null;
    }
    return parsed;
  }

  function getDueStatus(task) {
    if (!task.dueDate) return "nodate";
    const today = getOffsetISODate(0);
    if (!task.completed && task.dueDate < today) return "overdue";
    if (task.dueDate === today) return "today";
    if (task.dueDate > today) return "upcoming";
    return "past";
  }

  function formatDueDate(isoString) {
    const date = parseISODate(isoString);
    if (!date) return "";
    const today = getOffsetISODate(0);
    const tomorrow = getOffsetISODate(1);
    const yesterday = getOffsetISODate(-1);

    if (isoString === today) return "Today";
    if (isoString === tomorrow) return "Tomorrow";
    if (isoString === yesterday) return "Yesterday";

    const currentYear = new Date().getFullYear();
    const options =
      date.getFullYear() === currentYear
        ? { month: "short", day: "numeric" }
        : { month: "short", day: "numeric", year: "numeric" };

    return date.toLocaleDateString(undefined, options);
  }

  function formatHeaderDate() {
    const now = new Date();
    return now.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  /* ------------------------------------------------------------------------
     Storage Utilities
     ------------------------------------------------------------------------ */
  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `task_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function sanitizeTask(raw) {
    if (!raw || typeof raw !== "object") return null;
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title) return null;
    const validPriorities = ["high", "medium", "low"];
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : generateId(),
      title: title.slice(0, 120),
      description: typeof raw.description === "string" ? raw.description.trim().slice(0, 500) : "",
      priority: validPriorities.includes(raw.priority) ? raw.priority : "medium",
      dueDate: parseISODate(raw.dueDate) ? raw.dueDate : "",
      completed: Boolean(raw.completed),
      createdAt: typeof raw.createdAt === "number" ? raw.createdAt : Date.now(),
    };
  }

  function loadTasks() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        state.tasks = [];
        return;
      }
      const parsed = JSON.parse(saved);
      state.tasks = Array.isArray(parsed) ? parsed.map(sanitizeTask).filter(Boolean) : [];
    } catch (err) {
      state.tasks = [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
    } catch (err) {
      showToast("Could not save changes to LocalStorage.");
    }
  }

  /* ------------------------------------------------------------------------
     CRUD Operations
     ------------------------------------------------------------------------ */
  function addTask({ title, description = "", priority = "medium", dueDate = "" }) {
    const newTask = {
      id: generateId(),
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate: parseISODate(dueDate) ? dueDate : "",
      completed: false,
      createdAt: Date.now(),
    };
    state.tasks.unshift(newTask);

    let message = "Task added successfully";
    const today = getOffsetISODate(0);
    if (state.view === "completed") {
      state.view = "all";
      message = "Task added — switched to All Tasks";
    } else if (state.view === "today" && newTask.dueDate !== today) {
      message = "Task added (saved to All Tasks)";
    } else if (state.view === "overdue" && (!newTask.dueDate || newTask.dueDate >= today)) {
      message = "Task added (saved to All Tasks)";
    }

    saveTasks();
    render();
    showToast(message);
  }

  function updateTask(id, updates) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.title = updates.title.trim();
    task.description = (updates.description || "").trim();
    task.priority = updates.priority;
    task.dueDate = parseISODate(updates.dueDate) ? updates.dueDate : "";
    saveTasks();
    render();
    showToast("Task updated");
  }

  function toggleTaskCompletion(id) {
    const task = state.tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    saveTasks();
    render();
    showToast(task.completed ? "Task marked complete" : "Task moved to pending");
  }

  function deleteTask(id) {
    const index = state.tasks.findIndex((t) => t.id === id);
    if (index === -1) return;
    const [removed] = state.tasks.splice(index, 1);
    saveTasks();
    render();
    showToast("Task deleted", {
      label: "Undo",
      onAction: () => {
        if (!state.tasks.some((t) => t.id === removed.id)) {
          state.tasks.splice(Math.min(index, state.tasks.length), 0, removed);
          saveTasks();
          render();
        }
      },
    });
  }

  function clearCompletedTasks() {
    const removedEntries = state.tasks
      .map((task, index) => ({ task, index }))
      .filter((entry) => entry.task.completed);
    if (removedEntries.length === 0) return;

    state.tasks = state.tasks.filter((t) => !t.completed);
    saveTasks();
    render();
    showToast(
      `Cleared ${removedEntries.length} completed ${removedEntries.length === 1 ? "task" : "tasks"}`,
      {
        label: "Undo",
        onAction: () => {
          removedEntries
            .slice()
            .sort((a, b) => a.index - b.index)
            .forEach(({ task, index }) => {
              if (!state.tasks.some((t) => t.id === task.id)) {
                state.tasks.splice(Math.min(index, state.tasks.length), 0, task);
              }
            });
          saveTasks();
          render();
        },
      }
    );
  }

  /* ------------------------------------------------------------------------
     Filtering & Sorting
     ------------------------------------------------------------------------ */
  function getFilteredTasks() {
    const query = state.search.trim().toLowerCase();
    const today = getOffsetISODate(0);

    const filtered = state.tasks.filter((task) => {
      // View filter
      if (state.view === "pending" && task.completed) return false;
      if (state.view === "completed" && !task.completed) return false;
      if (state.view === "today" && (task.completed || task.dueDate !== today)) return false;
      if (state.view === "overdue" && (task.completed || !task.dueDate || task.dueDate >= today)) return false;

      // Priority filter
      if (state.priorityFilter !== "all" && task.priority !== state.priorityFilter) return false;

      // Due date filter
      if (state.dueFilter !== "all") {
        const status = getDueStatus(task);
        if (state.dueFilter === "overdue" && status !== "overdue") return false;
        if (state.dueFilter === "today" && status !== "today") return false;
        if (state.dueFilter === "upcoming" && status !== "upcoming") return false;
        if (state.dueFilter === "nodate" && status !== "nodate") return false;
      }

      // Search filter
      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = task.description.toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc) return false;
      }

      return true;
    });

    // Sort
    filtered.sort((a, b) => {
      if (state.sort === "dueDate") {
        if (!a.dueDate && !b.dueDate) return b.createdAt - a.createdAt;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const cmp = a.dueDate.localeCompare(b.dueDate);
        return cmp !== 0 ? cmp : PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
      }
      if (state.sort === "priority") {
        const diff = PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
        return diff !== 0 ? diff : b.createdAt - a.createdAt;
      }
      if (state.sort === "title") {
        return a.title.localeCompare(b.title);
      }
      // newest
      return b.createdAt - a.createdAt;
    });

    return filtered;
  }

  function hasActiveSecondaryFilters() {
    return (
      state.search.trim() !== "" ||
      state.priorityFilter !== "all" ||
      state.dueFilter !== "all" ||
      state.sort !== "newest"
    );
  }

  function resetFilters() {
    state.search = "";
    state.priorityFilter = "all";
    state.dueFilter = "all";
    state.sort = "newest";
    el.searchInput.value = "";
    el.priorityFilter.value = "all";
    el.dueFilter.value = "all";
    el.sortSelect.value = "newest";
    render();
  }

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getTimeGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning!";
    if (hour < 17) return "Good afternoon!";
    return "Good evening!";
  }

  function updateDescCharCount() {
    if (!el.descCharCount) return;
    el.descCharCount.textContent = `${el.taskDescInput.value.length}/500`;
  }

  function renderStats() {
    const today = getOffsetISODate(0);
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const dueToday = state.tasks.filter((t) => !t.completed && t.dueDate === today).length;
    const overdue = state.tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < today).length;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

    const highPending = state.tasks.filter((t) => !t.completed && t.priority === "high").length;
    const mediumPending = state.tasks.filter((t) => !t.completed && t.priority === "medium").length;
    const lowPending = state.tasks.filter((t) => !t.completed && t.priority === "low").length;

    // Welcome banner & SVG progress ring
    if (el.welcomeGreeting) {
      el.welcomeGreeting.textContent = getTimeGreeting();
    }
    if (el.welcomeSummary) {
      if (total === 0) {
        el.welcomeSummary.textContent = "Your workspace is clean and ready. Create your first task to start building momentum.";
      } else if (pending === 0) {
        el.welcomeSummary.textContent = `Amazing work — all ${total} ${total === 1 ? "task is" : "tasks are"} complete. Take a breather or plan what's next.`;
      } else {
        const parts = [];
        parts.push(`${pending} pending ${pending === 1 ? "task" : "tasks"}`);
        if (dueToday > 0) parts.push(`${dueToday} due today`);
        if (overdue > 0) parts.push(`${overdue} overdue`);
        el.welcomeSummary.textContent = `You have ${parts.join(", ")}. Stay focused on high-impact priorities first.`;
      }
    }
    if (el.welcomeRingValue) el.welcomeRingValue.textContent = `${rate}%`;
    if (el.welcomeRingProgress) {
      const offset = RING_CIRCUMFERENCE - (rate / 100) * RING_CIRCUMFERENCE;
      el.welcomeRingProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
      el.welcomeRingProgress.style.strokeDashoffset = `${offset}`;
    }
    if (el.welcomeDueToday) el.welcomeDueToday.textContent = dueToday;
    if (el.welcomeHighPriority) el.welcomeHighPriority.textContent = highPending;

    // Dashboard KPI cards
    el.statTotal.textContent = total;
    el.statTotalMeta.textContent =
      total === 0 ? "Ready to plan your day" : `${dueToday} due today`;

    el.statPending.textContent = pending;
    el.statPendingMeta.textContent =
      overdue > 0 ? `${overdue} overdue` : "Nothing overdue";
    el.statPendingMeta.classList.toggle("has-overdue", overdue > 0);

    el.statCompleted.textContent = completed;
    el.statCompletedMeta.textContent =
      completed === total && total > 0
        ? "All caught up!"
        : completed === 0
        ? "Check off tasks as you finish"
        : `${completed} of ${total} finished`;

    el.statRate.textContent = rate;
    if (el.statRateLabel) {
      el.statRateLabel.textContent =
        total === 0 ? "No tasks" : rate === 100 ? "Complete" : rate >= 50 ? "On track" : "Building";
    }
    el.progressFill.style.width = `${rate}%`;
    el.completionProgressBar.setAttribute("aria-valuenow", String(rate));

    // Sidebar badges & priority proportion bars
    el.navCountAll.textContent = total;
    el.navCountPending.textContent = pending;
    el.navCountCompleted.textContent = completed;
    el.navCountToday.textContent = dueToday;
    el.navCountOverdue.textContent = overdue;
    el.navCountOverdue.classList.toggle("has-alert", overdue > 0);

    el.sidebarHighCount.textContent = highPending;
    el.sidebarMediumCount.textContent = mediumPending;
    el.sidebarLowCount.textContent = lowPending;

    const denom = pending > 0 ? pending : 1;
    if (el.sidebarHighBar) el.sidebarHighBar.style.width = `${Math.round((highPending / denom) * 100)}%`;
    if (el.sidebarMediumBar) el.sidebarMediumBar.style.width = `${Math.round((mediumPending / denom) * 100)}%`;
    if (el.sidebarLowBar) el.sidebarLowBar.style.width = `${Math.round((lowPending / denom) * 100)}%`;

    // Clear Completed button state
    el.clearCompletedBtn.disabled = completed === 0;
  }

  function renderNavState() {
    el.pageTitle.textContent = VIEW_TITLES[state.view] || "All Tasks";
    if (el.taskSectionHeading) {
      el.taskSectionHeading.textContent = SECTION_HEADINGS[state.view] || "Your Tasks";
    }
    el.navItems.forEach((btn) => {
      const isActive = btn.dataset.view === state.view;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-current", isActive ? "page" : "false");
    });
    el.quickPriorityBtns.forEach((btn) => {
      const isActive = state.priorityFilter === btn.dataset.quickPriority;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function buildTaskCard(task) {
    const dueStatus = getDueStatus(task);
    const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
    const dueLabel = formatDueDate(task.dueDate);

    const card = document.createElement("article");
    card.className = `task-card priority-${task.priority}${task.completed ? " is-completed" : ""}`;
    card.setAttribute("role", "listitem");
    card.dataset.taskId = task.id;

    let dueBadgeHtml = "";
    if (task.dueDate) {
      let extraClass = "";
      let prefix = "";
      if (dueStatus === "overdue") {
        extraClass = "is-overdue";
        prefix = "Overdue · ";
      } else if (dueStatus === "today" && !task.completed) {
        extraClass = "is-today";
      }
      dueBadgeHtml = `
        <span class="badge badge-date ${extraClass}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          ${escapeHtml(prefix + dueLabel)}
        </span>
      `;
    }

    const doneBadgeHtml = task.completed
      ? `<span class="badge badge-status-done">Completed</span>`
      : "";

    card.innerHTML = `
      <label class="task-checkbox-label" title="${task.completed ? "Mark as pending" : "Mark as completed"}">
        <input
          type="checkbox"
          class="task-checkbox"
          data-action="toggle"
          ${task.completed ? "checked" : ""}
          aria-label="Mark '${escapeHtml(task.title)}' as ${task.completed ? "pending" : "completed"}"
        />
        <span class="checkbox-visual" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </span>
      </label>

      <div class="task-body">
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ""}
        <div class="task-meta">
          <span class="badge badge-priority-${task.priority}">
            <span class="priority-dot dot-${task.priority}" aria-hidden="true"></span>
            ${priorityLabel} Priority
          </span>
          ${dueBadgeHtml}
          ${doneBadgeHtml}
        </div>
      </div>

      <div class="task-actions">
        <button class="icon-btn task-action-edit" type="button" data-action="edit" aria-label="Edit '${escapeHtml(task.title)}'" title="Edit task">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="icon-btn task-action-delete" type="button" data-action="delete" aria-label="Delete '${escapeHtml(task.title)}'" title="Delete task">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
          </svg>
        </button>
      </div>
    `;

    return card;
  }

  function renderEmptyState() {
    const filteredActive = state.search.trim() !== "" || state.priorityFilter !== "all" || state.dueFilter !== "all";
    el.emptyState.hidden = false;

    if (filteredActive) {
      el.emptyStateTitle.textContent = "No matching tasks";
      el.emptyStateText.textContent = "Try adjusting your search query or clearing active filters.";
      el.emptyStateBtnLabel.textContent = "Reset Filters";
      el.emptyStateBtn.dataset.emptyAction = "reset";
    } else if (state.view === "completed") {
      el.emptyStateTitle.textContent = "No completed tasks yet";
      el.emptyStateText.textContent = "Check off tasks from your list and they will appear here.";
      el.emptyStateBtnLabel.textContent = "View Pending Tasks";
      el.emptyStateBtn.dataset.emptyAction = "pending";
    } else if (state.view === "pending" && state.tasks.length > 0) {
      el.emptyStateTitle.textContent = "All caught up!";
      el.emptyStateText.textContent = "Every task is completed. Add a new task whenever you are ready.";
      el.emptyStateBtnLabel.textContent = "Add Task";
      el.emptyStateBtn.dataset.emptyAction = "add";
    } else if (state.view === "today") {
      el.emptyStateTitle.textContent = "Nothing due today";
      el.emptyStateText.textContent = "Your schedule for today is clear. Enjoy or plan ahead.";
      el.emptyStateBtnLabel.textContent = "Add Task for Today";
      el.emptyStateBtn.dataset.emptyAction = "add-today";
    } else if (state.view === "overdue") {
      el.emptyStateTitle.textContent = "Zero overdue tasks";
      el.emptyStateText.textContent = "Great job staying on top of your deadlines!";
      el.emptyStateBtnLabel.textContent = "View All Tasks";
      el.emptyStateBtn.dataset.emptyAction = "all";
    } else {
      el.emptyStateTitle.textContent = "No tasks yet";
      el.emptyStateText.textContent = "Create your first task to start organizing your work and tracking progress.";
      el.emptyStateBtnLabel.textContent = "Create Task";
      el.emptyStateBtn.dataset.emptyAction = "add";
    }
  }

  function renderToolbarState() {
    const hasSearch = state.search.length > 0;
    el.searchClearBtn.hidden = !hasSearch;
    el.searchBox.classList.toggle("has-value", hasSearch);
    el.resetFiltersBtn.hidden = !hasActiveSecondaryFilters();

    const chips = [];
    if (state.priorityFilter !== "all") {
      chips.push(`Priority: ${state.priorityFilter}`);
    }
    if (state.dueFilter !== "all") {
      const labels = {
        overdue: "Overdue",
        today: "Due Today",
        upcoming: "Upcoming",
        nodate: "No Due Date",
      };
      chips.push(`Date: ${labels[state.dueFilter]}`);
    }
    if (state.search.trim()) {
      chips.push(`Search: "${state.search.trim()}"`);
    }

    if (chips.length > 0) {
      el.activeFilterChip.textContent = chips.join(" · ");
      el.activeFilterChip.hidden = false;
    } else {
      el.activeFilterChip.hidden = true;
    }
  }

  function render() {
    renderStats();
    renderNavState();
    renderToolbarState();

    const tasks = getFilteredTasks();
    el.resultsCountText.textContent = `Showing ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;

    el.taskList.innerHTML = "";
    if (tasks.length === 0) {
      renderEmptyState();
    } else {
      el.emptyState.hidden = true;
      const fragment = document.createDocumentFragment();
      tasks.forEach((task) => fragment.appendChild(buildTaskCard(task)));
      el.taskList.appendChild(fragment);
    }
  }

  /* ------------------------------------------------------------------------
     Modal Management
     ------------------------------------------------------------------------ */
  function openModal({ task = null, presetDate = "" } = {}) {
    el.titleError.hidden = true;
    el.taskTitleInput.classList.remove("is-invalid");

    if (task) {
      el.modalTitle.textContent = "Edit Task";
      el.modalSubmitBtn.textContent = "Update Task";
      el.taskIdInput.value = task.id;
      el.taskTitleInput.value = task.title;
      el.taskDescInput.value = task.description || "";
      el.taskDueDateInput.value = task.dueDate || "";
      const radio = el.taskForm.querySelector(`input[name="priority"][value="${task.priority}"]`);
      if (radio) radio.checked = true;
    } else {
      el.modalTitle.textContent = "Add New Task";
      el.modalSubmitBtn.textContent = "Save Task";
      el.taskForm.reset();
      el.taskIdInput.value = "";
      el.taskDueDateInput.value = presetDate;
      const defaultRadio = el.taskForm.querySelector('input[name="priority"][value="medium"]');
      if (defaultRadio) defaultRadio.checked = true;
    }

    updateDescCharCount();
    el.taskModalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => el.taskTitleInput.focus(), 20);
  }

  function closeModal() {
    el.taskModalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  /* ------------------------------------------------------------------------
     Mobile Sidebar Drawer
     ------------------------------------------------------------------------ */
  function setSidebarOpen(isOpen) {
    el.sidebar.classList.toggle("is-open", isOpen);
    el.sidebarBackdrop.classList.toggle("is-open", isOpen);
    el.menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else if (el.taskModalBackdrop.hidden) {
      document.body.style.overflow = "";
    }
  }

  /* ------------------------------------------------------------------------
     Toasts
     ------------------------------------------------------------------------ */
  function showToast(message, action = null) {
    const toast = document.createElement("div");
    toast.className = "toast";

    const textSpan = document.createElement("span");
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    let timer;
    const dismiss = () => {
      window.clearTimeout(timer);
      toast.classList.add("is-leaving");
      window.setTimeout(() => toast.remove(), 220);
    };

    if (action && typeof action.onAction === "function") {
      let handled = false;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-undo-btn";
      btn.textContent = action.label;
      btn.addEventListener("click", () => {
        if (handled) return;
        handled = true;
        btn.disabled = true;
        action.onAction();
        dismiss();
      });
      toast.appendChild(btn);
    }

    el.toastRegion.appendChild(toast);
    timer = window.setTimeout(dismiss, action ? 5000 : 2800);
  }

  /* ------------------------------------------------------------------------
     Event Listeners
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Sidebar drawer
    el.menuToggleBtn.addEventListener("click", () => setSidebarOpen(true));
    el.sidebarCloseBtn.addEventListener("click", () => setSidebarOpen(false));
    el.sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));

    // Add task triggers
    el.sidebarAddBtn.addEventListener("click", () => {
      setSidebarOpen(false);
      openModal();
    });
    el.headerAddBtn.addEventListener("click", () => openModal());
    el.clearCompletedBtn.addEventListener("click", clearCompletedTasks);

    // Navigation view switching
    el.navItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        setSidebarOpen(false);
        render();
      });
    });

    // Sidebar priority quick filter
    el.quickPriorityBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.dataset.quickPriority;
        state.view = "pending";
        state.priorityFilter = state.priorityFilter === chosen ? "all" : chosen;
        el.priorityFilter.value = state.priorityFilter;
        setSidebarOpen(false);
        render();
      });
    });

    // Quick add form
    el.quickAddForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = el.quickTitleInput.value.trim();
      if (!title) {
        el.quickAddForm.classList.add("is-invalid");
        showToast("Please enter a task title.");
        el.quickTitleInput.focus();
        return;
      }
      el.quickAddForm.classList.remove("is-invalid");
      addTask({
        title,
        priority: el.quickPrioritySelect.value,
        dueDate: el.quickDueDateInput.value,
      });
      el.quickTitleInput.value = "";
      el.quickDueDateInput.value = "";
      el.quickPrioritySelect.value = "medium";
      el.quickTitleInput.focus();
    });

    el.quickTitleInput.addEventListener("input", () => {
      if (el.quickTitleInput.value.trim()) {
        el.quickAddForm.classList.remove("is-invalid");
      }
    });

    // Search, filters, sort
    el.searchInput.addEventListener("input", (event) => {
      state.search = event.target.value;
      render();
    });

    el.searchClearBtn.addEventListener("click", () => {
      state.search = "";
      el.searchInput.value = "";
      render();
      el.searchInput.focus();
    });

    el.priorityFilter.addEventListener("change", (event) => {
      state.priorityFilter = event.target.value;
      render();
    });

    el.dueFilter.addEventListener("change", (event) => {
      state.dueFilter = event.target.value;
      render();
    });

    el.sortSelect.addEventListener("change", (event) => {
      state.sort = event.target.value;
      render();
    });

    el.resetFiltersBtn.addEventListener("click", resetFilters);

    // Task list delegated actions
    el.taskList.addEventListener("click", (event) => {
      const actionEl = event.target.closest("[data-action]");
      if (!actionEl) return;
      const card = actionEl.closest(".task-card");
      if (!card) return;
      const taskId = card.dataset.taskId;
      const action = actionEl.dataset.action;

      if (action === "edit") {
        const task = state.tasks.find((t) => t.id === taskId);
        if (task) openModal({ task });
      } else if (action === "delete") {
        deleteTask(taskId);
      }
    });

    el.taskList.addEventListener("change", (event) => {
      if (event.target.matches('input[data-action="toggle"]')) {
        const card = event.target.closest(".task-card");
        if (card) toggleTaskCompletion(card.dataset.taskId);
      }
    });

    // Empty state CTA
    el.emptyStateBtn.addEventListener("click", () => {
      const action = el.emptyStateBtn.dataset.emptyAction;
      if (action === "reset") {
        resetFilters();
      } else if (action === "pending") {
        state.view = "pending";
        render();
      } else if (action === "all") {
        state.view = "all";
        render();
      } else if (action === "add-today") {
        openModal({ presetDate: getOffsetISODate(0) });
      } else {
        openModal();
      }
    });

    // Modal controls
    el.modalCloseBtn.addEventListener("click", closeModal);
    el.modalCancelBtn.addEventListener("click", closeModal);
    el.taskModalBackdrop.addEventListener("click", (event) => {
      if (event.target === el.taskModalBackdrop) closeModal();
    });

    // Date presets in modal
    el.datePresetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.datePreset;
        if (preset === "today") el.taskDueDateInput.value = getOffsetISODate(0);
        else if (preset === "tomorrow") el.taskDueDateInput.value = getOffsetISODate(1);
        else if (preset === "week") el.taskDueDateInput.value = getOffsetISODate(7);
        else el.taskDueDateInput.value = "";
      });
    });

    // Modal form submit
    el.taskForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = el.taskTitleInput.value.trim();
      if (!title) {
        el.titleError.hidden = false;
        el.taskTitleInput.classList.add("is-invalid");
        el.taskTitleInput.focus();
        return;
      }

      const priorityInput = el.taskForm.querySelector('input[name="priority"]:checked');
      const payload = {
        title,
        description: el.taskDescInput.value,
        priority: priorityInput ? priorityInput.value : "medium",
        dueDate: el.taskDueDateInput.value,
      };

      const editingId = el.taskIdInput.value;
      if (editingId) {
        updateTask(editingId, payload);
      } else {
        addTask(payload);
      }
      closeModal();
    });

    el.taskTitleInput.addEventListener("input", () => {
      if (el.taskTitleInput.value.trim()) {
        el.titleError.hidden = true;
        el.taskTitleInput.classList.remove("is-invalid");
      }
    });

    el.taskDescInput.addEventListener("input", updateDescCharCount);

    // Keyboard shortcuts
    document.addEventListener("keydown", (event) => {
      const targetTag = event.target.tagName.toLowerCase();
      const isTyping = targetTag === "input" || targetTag === "textarea" || targetTag === "select";

      if (event.key === "Escape") {
        if (!el.taskModalBackdrop.hidden) {
          closeModal();
        } else if (el.sidebar.classList.contains("is-open")) {
          setSidebarOpen(false);
        } else if (event.target === el.searchInput && state.search) {
          state.search = "";
          el.searchInput.value = "";
          render();
        }
      } else if (event.key === "/" && !isTyping && el.taskModalBackdrop.hidden) {
        event.preventDefault();
        el.searchInput.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    el.currentDateText.textContent = formatHeaderDate();
    loadTasks();
    bindEvents();
    render();
  }

  init();
})();
