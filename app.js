const STORAGE_KEY = "homework-todo-tasks-v1";
const APPEARANCE_KEY = "homework-todo-background-v1";
const SECONDARY_KEY = "homework-todo-secondary-v1";
const DEFAULT_BACKGROUND = "#f4f6fa";
const DEFAULT_SECONDARY = "#17233c";

const statusLabels = {
  "not-started": "Not Started",
  started: "Started",
  submitted: "Submitted",
  corrections: "Corrections",
  corrected: "Corrected",
  graded: "Graded",
};

const urgencyLabels = {
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
};

let tasks = loadTasks();
let activeFilter = "all";
let searchQuery = "";

const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const taskModal = document.querySelector("#task-modal");
const taskForm = document.querySelector("#task-form");
const appearanceModal = document.querySelector("#appearance-modal");
const appearanceForm = document.querySelector("#appearance-form");
const backgroundColor = document.querySelector("#background-color");
const backgroundColorText = document.querySelector("#background-color-text");
const secondaryColor = document.querySelector("#secondary-color");
const secondaryColorText = document.querySelector("#secondary-color-text");

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadBackground() {
  const saved = localStorage.getItem(APPEARANCE_KEY);
  return /^#[0-9a-f]{6}$/i.test(saved ?? "") ? saved : DEFAULT_BACKGROUND;
}

function loadSecondary() {
  const saved = localStorage.getItem(SECONDARY_KEY);
  return /^#[0-9a-f]{6}$/i.test(saved ?? "") ? saved : DEFAULT_SECONDARY;
}

function applyBackground(color) {
  document.documentElement.style.setProperty("--paper", color);
  backgroundColor.value = color;
  backgroundColorText.value = color.toUpperCase();
  syncColorPicker("background", color);
}

function applySecondary(color) {
  document.documentElement.style.setProperty("--navy", color);
  document.documentElement.style.setProperty("--navy-soft", color);
  secondaryColor.value = color;
  secondaryColorText.value = color.toUpperCase();
  syncColorPicker("secondary", color);
}

const colorPickerStates = new Map();

function hexToHsv(hex) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;

  if (delta !== 0) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  if (h < 0) h += 360;

  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

function hsvToHex(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (channel) => Math.round((channel + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function updatePickerDots(picker, h, s, v) {
  const wheel = picker.querySelector(".hue-wheel");
  const wheelDot = picker.querySelector(".hue-dot");
  const square = picker.querySelector(".saturation-square");
  const squareDot = picker.querySelector(".saturation-dot");
  const wheelRect = wheel.getBoundingClientRect();
  const radius = (wheelRect.width / 2) - 10;
  const radians = (h - 90) * Math.PI / 180;

  wheelDot.style.left = `${wheelRect.width / 2 + Math.cos(radians) * radius}px`;
  wheelDot.style.top = `${wheelRect.height / 2 + Math.sin(radians) * radius}px`;
  square.style.setProperty("--hue-color", hsvToHex(h, 1, 1));
  squareDot.style.left = `${s * 100}%`;
  squareDot.style.top = `${(1 - v) * 100}%`;
  wheel.setAttribute("aria-valuetext", `${Math.round(h)} degrees`);
  square.setAttribute("aria-valuetext", `${Math.round(s * 100)}% saturation, ${Math.round(v * 100)}% brightness`);
}

function syncColorPicker(name, hex) {
  const picker = document.querySelector(`[data-color-picker="${name}"]`);
  if (!picker || !/^#[0-9a-f]{6}$/i.test(hex)) return;
  const state = colorPickerStates.get(name);
  const hsv = hexToHsv(hex);
  if (state) {
    state.h = hsv.h;
    state.s = hsv.s;
    state.v = hsv.v;
  }
  updatePickerDots(picker, hsv.h, hsv.s, hsv.v);
}

function setupColorPicker(name, onChange) {
  const picker = document.querySelector(`[data-color-picker="${name}"]`);
  const wheel = picker.querySelector(".hue-wheel");
  const square = picker.querySelector(".saturation-square");
  const textInput = picker.querySelector(".hex-input");
  const state = { h: 0, s: 1, v: 1 };
  colorPickerStates.set(name, state);

  const updateFromState = () => {
    const hex = hsvToHex(state.h, state.s, state.v);
    onChange(hex);
  };

  const dragWheel = (event) => {
    const rect = wheel.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    state.h = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    updatePickerDots(picker, state.h, state.s, state.v);
    updateFromState();
  };

  const dragSquare = (event) => {
    const rect = square.getBoundingClientRect();
    state.s = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    state.v = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height));
    updatePickerDots(picker, state.h, state.s, state.v);
    updateFromState();
  };

  const beginDrag = (element, drag) => {
    element.addEventListener("pointerdown", (event) => {
      element.setPointerCapture(event.pointerId);
      drag(event);
    });
    element.addEventListener("pointermove", (event) => {
      if (element.hasPointerCapture(event.pointerId)) drag(event);
    });
  };

  beginDrag(wheel, dragWheel);
  beginDrag(square, dragSquare);
  textInput.addEventListener("input", () => {
    if (/^#[0-9a-f]{6}$/i.test(textInput.value)) onChange(textInput.value);
  });
}

function createTaskId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value ?? "";
  return element.innerHTML;
}

function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${task.dueDate}T00:00:00`);
  return due < today;
}

function formatDueDate(dateString) {
  if (!dateString) return "No due date";
  const due = new Date(`${dateString}T00:00:00`);
  return due.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: due.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

function getFilteredTasks() {
  return tasks
    .filter((task) => {
      if (activeFilter === "active") return !task.completed;
      if (activeFilter === "completed") return task.completed;
      return true;
    })
    .filter((task) => {
      if (!searchQuery) return true;
      const searchable = `${task.name} ${task.notes} ${statusLabels[task.status]} ${urgencyLabels[task.urgency]}`.toLowerCase();
      return searchable.includes(searchQuery);
    })
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (isOverdue(a) !== isOverdue(b)) return isOverdue(a) ? -1 : 1;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

function render() {
  const filteredTasks = getFilteredTasks();
  taskList.innerHTML = filteredTasks.map(renderTask).join("");
  emptyState.hidden = filteredTasks.length !== 0;

  const overdueCount = tasks.filter(isOverdue).length;
  document.querySelector("#total-count").textContent = tasks.length;
  document.querySelector("#progress-count").textContent = tasks.filter(
    (task) => !task.completed && task.status !== "not-started",
  ).length;
  document.querySelector("#overdue-count").textContent = overdueCount;
  document.querySelector("#completed-count").textContent = tasks.filter((task) => task.completed).length;
}

function renderTask(task) {
  const overdue = isOverdue(task);
  const dueText = overdue ? `Overdue · ${formatDueDate(task.dueDate)}` : formatDueDate(task.dueDate);
  const noteText = task.notes ? `<p class="task-notes">${escapeHtml(task.notes)}</p>` : "";

  return `
    <article class="task-card ${overdue ? "overdue" : ""} ${task.completed ? "completed" : ""}"
      data-task-id="${task.id}" data-urgency="${task.urgency}">
      <button class="task-check" type="button" data-action="toggle"
        aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}"
        aria-pressed="${task.completed}">✓</button>
      <div class="task-content">
        <div class="task-title-row">
          <h2 class="task-title">${escapeHtml(task.name)}</h2>
        </div>
        <div class="task-meta">
          <span class="status-badge" data-status="${task.status}">${statusLabels[task.status]}</span>
          <span class="priority-badge" data-urgency="${task.urgency}">${urgencyLabels[task.urgency]}</span>
          <span class="due-badge">${escapeHtml(dueText)}</span>
        </div>
        ${noteText}
      </div>
      <div class="task-actions">
        <button class="icon-button" type="button" data-action="edit" aria-label="Edit task" title="Edit">✎</button>
        <button class="icon-button" type="button" data-action="delete" aria-label="Delete task" title="Delete">×</button>
      </div>
    </article>
  `;
}

function openTaskModal(task = null) {
  taskForm.reset();
  document.querySelector("#task-id").value = task?.id ?? "";
  document.querySelector("#modal-title").textContent = task ? "Edit task" : "Add a task";
  document.querySelector("#task-name").value = task?.name ?? "";
  document.querySelector("#task-due-date").value = task?.dueDate ?? "";
  document.querySelector("#task-urgency").value = task?.urgency ?? "medium";
  document.querySelector("#task-status").value = task?.status ?? "not-started";
  document.querySelector("#task-notes").value = task?.notes ?? "";
  taskModal.showModal();
  document.querySelector("#task-name").focus();
}

function closeTaskModal() {
  taskModal.close();
}

document.querySelector("#open-task-modal").addEventListener("click", () => openTaskModal());
document.querySelector("#close-task-modal").addEventListener("click", closeTaskModal);
document.querySelector("#cancel-task-modal").addEventListener("click", closeTaskModal);

taskModal.addEventListener("click", (event) => {
  if (event.target === taskModal) closeTaskModal();
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const id = document.querySelector("#task-id").value;
  const taskData = {
    name: document.querySelector("#task-name").value.trim(),
    dueDate: document.querySelector("#task-due-date").value,
    urgency: document.querySelector("#task-urgency").value,
    status: document.querySelector("#task-status").value,
    notes: document.querySelector("#task-notes").value.trim(),
  };

  if (!taskData.name) return;

  if (id) {
    const task = tasks.find((item) => item.id === id);
    if (task) Object.assign(task, taskData);
  } else {
    tasks.push({
      id: createTaskId(),
      ...taskData,
      completed: false,
      createdAt: new Date().toISOString(),
    });
  }

  saveTasks();
  closeTaskModal();
  render();
});

taskList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const card = button.closest("[data-task-id]");
  const task = tasks.find((item) => item.id === card.dataset.taskId);
  if (!task) return;

  if (button.dataset.action === "toggle") {
    task.completed = !task.completed;
  } else if (button.dataset.action === "edit") {
    openTaskModal(task);
    return;
  } else if (button.dataset.action === "delete") {
    if (!window.confirm(`Delete "${task.name}"?`)) return;
    tasks = tasks.filter((item) => item.id !== task.id);
  }

  saveTasks();
  render();
});

document.querySelectorAll(".filter-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".filter-tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    activeFilter = tab.dataset.filter;
    render();
  });
});

document.querySelector("#task-search").addEventListener("input", (event) => {
  searchQuery = event.target.value.trim().toLowerCase();
  render();
});

document.querySelector("#open-appearance-modal").addEventListener("click", () => {
  const savedColor = loadBackground();
  const savedSecondary = loadSecondary();
  applyBackground(savedColor);
  applySecondary(savedSecondary);
  appearanceModal.showModal();
});

function closeAppearanceModal() {
  applyBackground(loadBackground());
  applySecondary(loadSecondary());
  appearanceModal.close();
}

document.querySelector("#close-appearance-modal").addEventListener("click", closeAppearanceModal);
appearanceModal.addEventListener("click", (event) => {
  if (event.target === appearanceModal) closeAppearanceModal();
});

backgroundColor.addEventListener("input", () => {
  backgroundColorText.value = backgroundColor.value.toUpperCase();
});

backgroundColorText.addEventListener("input", () => {
  if (/^#[0-9a-f]{6}$/i.test(backgroundColorText.value)) {
    backgroundColor.value = backgroundColorText.value;
  }
});

secondaryColor.addEventListener("input", () => {
  secondaryColorText.value = secondaryColor.value.toUpperCase();
  applySecondary(secondaryColor.value);
});

secondaryColorText.addEventListener("input", () => {
  if (/^#[0-9a-f]{6}$/i.test(secondaryColorText.value)) {
    secondaryColor.value = secondaryColorText.value;
    applySecondary(secondaryColorText.value);
  }
});

document.querySelectorAll(".color-preset").forEach((preset) => {
  preset.addEventListener("click", () => {
    applyBackground(preset.dataset.color);
  });
});

document.querySelector("#reset-background").addEventListener("click", () => {
  applyBackground(DEFAULT_BACKGROUND);
  applySecondary(DEFAULT_SECONDARY);
});

appearanceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const color = backgroundColorText.value;
  const secondary = secondaryColorText.value;
  if (!/^#[0-9a-f]{6}$/i.test(color) || !/^#[0-9a-f]{6}$/i.test(secondary)) return;
  applyBackground(color);
  applySecondary(secondary);
  localStorage.setItem(APPEARANCE_KEY, color.toLowerCase());
  localStorage.setItem(SECONDARY_KEY, secondary.toLowerCase());
  appearanceModal.close();
});

setupColorPicker("background", (color) => {
  applyBackground(color);
});

setupColorPicker("secondary", (color) => {
  applySecondary(color);
});

applyBackground(loadBackground());
applySecondary(loadSecondary());
render();
