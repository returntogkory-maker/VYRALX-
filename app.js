const $ = (selector) => document.querySelector(selector);

const pages = {
  overview: "Overview",
  shorts: "Shorts Intelligence",
  longform: "Long-form Intelligence",
  unified: "Unified Intelligence",
  mission: "Mission 100K",
  tasks: "Task Manager",
  achievements: "Achievements",
  reports: "Reports & Export"
};

const defaultTasks = [
  { id: 1, title: "Plan next YouTube Short", type: "Shorts", done: false },
  { id: 2, title: "Work on long-form video", type: "Long-form", done: false },
  { id: 3, title: "Review channel performance", type: "Channel", done: false }
];

let tasks;

try {
  const savedTasks = JSON.parse(localStorage.getItem("vx_tasks"));
  tasks = Array.isArray(savedTasks) ? savedTasks : defaultTasks;
} catch {
  tasks = defaultTasks;
}

function save() {
  localStorage.setItem("vx_tasks", JSON.stringify(tasks));
  renderTasks();
}

function go(page) {
  if (!pages[page]) return;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === `page-${page}`);
  });

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const title = $("#pageTitle");
  if (title) title.textContent = pages[page];

  const sidebar = $(".sidebar");
  if (sidebar) sidebar.classList.remove("open");
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => go(button.dataset.page));
});

document.addEventListener("click", event => {
  const target = event.target.closest("[data-goto]");
  if (target) go(target.dataset.goto);
});

const menuBtn = $("#menuBtn");
if (menuBtn) {
  menuBtn.addEventListener("click", () => {
    $(".sidebar")?.classList.toggle("open");
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderTasks() {
  const completed = tasks.filter(task => task.done).length;

  const count = $("#taskCount");
  if (count) {
    count.textContent = `${completed} / ${tasks.length} COMPLETE`;
  }

  const list = $("#taskList");

  if (list) {
    list.innerHTML = tasks.length
      ? tasks.map(task => `
        <div class="task-item">
          <input type="checkbox" data-task-check="${task.id}" ${task.done ? "checked" : ""}>
          <span class="${task.done ? "done" : ""}">${escapeHTML(task.title)}</span>
          <small>${escapeHTML(task.type)}</small>
          <button type="button" data-task-delete="${task.id}" aria-label="Delete task">✕</button>
        </div>
      `).join("")
      : '<p class="no-tasks">No tasks yet. Add your first task above.</p>';
  }

  const preview = $("#overviewTasks");

  if (preview) {
    const pending = tasks.filter(task => !task.done).slice(0, 4);

    preview.innerHTML = pending.length
      ? pending.map(task => `
        <div class="task-preview">
          <input type="checkbox" data-task-check="${task.id}">
          <span>${escapeHTML(task.title)}</span>
          <small>${escapeHTML(task.type)}</small>
        </div>
      `).join("")
      : '<p class="no-tasks">All caught up. Great work!</p>';
  }
}

const taskForm = $("#taskForm");

if (taskForm) {
  taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const input = $("#taskInput");
    const type = $("#taskType");

    const title = input?.value.trim();
    if (!title) return;

    tasks.unshift({
      id: Date.now(),
      title,
      type: type?.value || "General",
      done: false
    });

    input.value = "";
    save();
  });
}

document.addEventListener("change", event => {
  const checkbox = event.target.closest("[data-task-check]");
  if (!checkbox) return;

  const id = Number(checkbox.dataset.taskCheck);
  const task = tasks.find(item => item.id === id);

  if (task) {
    task.done = checkbox.checked;
    save();
  }
});

document.addEventListener("click", event => {
  const deleteButton = event.target.closest("[data-task-delete]");
  if (!deleteButton) return;

  const id = Number(deleteButton.dataset.taskDelete);
  tasks = tasks.filter(task => task.id !== id);
  save();
});

function startMissionCountdown() {
  const display = $("#missionCountdown");
  if (!display) return;

  // Midnight after 31 December 2026, Indian Standard Time.
  const targetTime = new Date("2027-01-01T00:00:00+05:30").getTime();

  function updateCountdown() {
    const remaining = Math.max(0, targetTime - Date.now());

    const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((remaining / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((remaining / (1000 * 60)) % 60);
    const seconds = Math.floor((remaining / 1000) % 60);

    display.textContent =
      `${days} DAYS  ${String(hours).padStart(2, "0")} HOURS  ` +
      `${String(minutes).padStart(2, "0")} MINUTES  ` +
      `${String(seconds).padStart(2, "0")} SECONDS`;

    if (remaining <= 0) {
      clearInterval(countdownInterval);
      display.textContent = "0 DAYS  00 HOURS  00 MINUTES  00 SECONDS";
    }
  }

  updateCountdown();
  const countdownInterval = setInterval(updateCountdown, 1000);
}

const exportBtn = $("#exportBtn");

if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    const report = [
      "VYRALX — CREATOR COMMAND CENTRE",
      "TASK REPORT",
      `Generated: ${new Date().toLocaleString("en-IN")}`,
      "",
      ...tasks.map(task =>
        `${task.done ? "[x]" : "[ ]"} ${task.title} — ${task.type}`
      )
    ].join("\n");

    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "VYRALX-report.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    const status = $("#exportStatus");
    if (status) status.textContent = "Report exported successfully.";
  });
}

renderTasks();
startMissionCountdown();
    
