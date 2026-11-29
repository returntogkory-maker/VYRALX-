
const pages = {
  overview: "Command Centre",
  shorts: "Shorts Intelligence",
  longform: "Long-form Intelligence",
  unified: "Channel Intelligence",
  mission: "Mission 100K",
  tasks: "Task Manager",
  achievements: "Achievements",
  reports: "Reports & Exports"
};

let tasks = JSON.parse(localStorage.getItem("vx_tasks") || "null") || [
  {id:1,title:"Review the latest Short's retention",type:"Analytics",done:false},
  {id:2,title:"Write one strong, relatable video hook",type:"Creation",done:false},
  {id:3,title:"Plan the next upload",type:"Publishing",done:false}
];

const $ = s => document.querySelector(s);

function save() {
  localStorage.setItem("vx_tasks", JSON.stringify(tasks));
  renderTasks();
}

function go(page) {
  document.querySelectorAll(".page").forEach(x => x.classList.remove("active"));
  $("#page-" + page)?.classList.add("active");
  document.querySelectorAll(".nav-item").forEach(x =>
    x.classList.toggle("active", x.dataset.page === page)
  );
  $("#pageTitle").textContent = pages[page] || "Command Centre";
  $("#sidebar").classList.remove("open");
}

$("#nav").addEventListener("click", e => {
  const b = e.target.closest("[data-page]");
  if (b) go(b.dataset.page);
});

document.addEventListener("click", e => {
  const b = e.target.closest("[data-goto]");
  if (b) go(b.dataset.goto);
});

$("#menuBtn").addEventListener("click", () =>
  $("#sidebar").classList.toggle("open")
);

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  }[c]));
}

function renderTasks() {
  const list = $("#taskList");
  if (!list) return;

  const completed = tasks.filter(t => t.done).length;
  $("#taskCount").textContent = `${completed} / ${tasks.length} COMPLETE`;

  list.innerHTML = tasks.length
    ? tasks.map(t => `
      <div class="task-item">
        <input type="checkbox" data-toggle="${t.id}" ${t.done ? "checked" : ""}>
        <span class="${t.done ? "done" : ""}">${escapeHTML(t.title)}</span>
        <small>${escapeHTML(t.type)}</small>
        <button data-delete="${t.id}">✕</button>
      </div>
    `).join("")
    : '<div class="no-tasks">No missions yet.</div>';

  const preview = $("#overviewTasks");
  if (preview) {
    preview.innerHTML = tasks.slice(0,4).map(t => `
      <div class="task-preview">
        <input type="checkbox" data-toggle="${t.id}" ${t.done ? "checked" : ""}>
        <span class="${t.done ? "done" : ""}">${escapeHTML(t.title)}</span>
        <small>${escapeHTML(t.type)}</small>
      </div>
    `).join("") || '<div class="no-tasks">No tasks added yet.</div>';
  }
}

$("#taskForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("#taskInput").value.trim();
  if (!title) return;

  tasks.unshift({
    id: Date.now(),
    title,
    type: $("#taskType").value,
    done: false
  });

  $("#taskInput").value = "";
  save();
});

document.addEventListener("change", e => {
  if (e.target.matches("[data-toggle]")) {
    const t = tasks.find(x => x.id === Number(e.target.dataset.toggle));
    if (t) {
      t.done = e.target.checked;
      save();
    }
  }
});

document.addEventListener("click", e => {
  if (e.target.matches("[data-delete]")) {
    tasks = tasks.filter(t => t.id !== Number(e.target.dataset.delete));
    save();
  }
});

$("#exportBtn").addEventListener("click", () => {
  const report = [
    "VYRALX — CREATOR WORKSPACE REPORT",
    "Channel: Relatable Enough",
    "Mission: 100,000 subscribers",
    "Refresh target: 15 minutes",
    "",
    "TASKS",
    ...tasks.map(t => `${t.done ? "[x]" : "[ ]"} ${t.title} — ${t.type}`),
    "",
    "NOTE: YouTube analytics backend is not connected yet."
  ].join("\n");

  const blob = new Blob([report], {type:"text/plain"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "VYRALX-report.txt";
  a.click();
  URL.revokeObjectURL(a.href);
});

renderTasks();
