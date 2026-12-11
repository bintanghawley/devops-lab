const form = document.getElementById("task-form");
const formHeading = document.getElementById("form-heading");
const formEndpoint = document.getElementById("form-endpoint");
const taskIdInput = document.getElementById("task-id");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const statusInput = document.getElementById("task-status");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const refreshBtn = document.getElementById("refresh-btn");
const taskListEl = document.getElementById("task-list");
const alertBox = document.getElementById("alert-box");
const searchInput = document.getElementById("task-search");
const visibleCountEl = document.getElementById("visible-count");
const filterTabs = document.querySelectorAll(".filter-tab");

let currentTasks = [];
let activeFilter = "all";

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function formatUptime(totalSeconds) {
    const secs = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const days = Math.floor(secs / 86400);
    const hours = Math.floor((secs % 86400) / 3600);
    const minutes = Math.floor((secs % 3600) / 60);
    const seconds = secs % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
}

function showError(message) {
    alertBox.textContent = message;
    alertBox.classList.remove("hidden");
}

function clearError() {
    alertBox.textContent = "";
    alertBox.classList.add("hidden");
}

function resetForm() {
    taskIdInput.value = "";
    titleInput.value = "";
    descriptionInput.value = "";
    statusInput.value = "todo";
    formHeading.textContent = "New Task";
    formEndpoint.textContent = "POST /api/tasks";
    submitBtn.textContent = "Create Task";
    cancelEditBtn.classList.add("hidden");
}

function setServiceChip(elementId, label, isOk) {
    const el = document.getElementById(elementId);
    el.querySelector(".chip-text").textContent = label;
    el.classList.remove("status-ok", "status-error");
    el.classList.add(isOk ? "status-ok" : "status-error");
}

async function fetchStatus() {
    try {
        const [healthRes, readyRes, statusRes] = await Promise.all([
            fetch("/health"),
            fetch("/ready"),
            fetch("/api/status"),
        ]);

        setServiceChip("health-pill", healthRes.ok ? "API: Healthy" : "API: Error", healthRes.ok);
        setServiceChip("ready-pill", readyRes.ok ? "PostgreSQL: Ready" : "PostgreSQL: Down", readyRes.ok);

        if (statusRes.ok) {
            const data = await statusRes.json();
            document.getElementById("env-badge").textContent = data.environment;
            document.getElementById("env-runtime-value").textContent = data.environment;
            document.getElementById("host-value").textContent = data.hostname;
            document.getElementById("uptime-value").textContent = formatUptime(data.uptime_seconds);
            document.getElementById("db-state-value").textContent = data.database;

            const total = data.tasks.total;
            const done = data.tasks.done;
            const rate = total > 0 ? Math.round((done / total) * 100) : 0;

            document.getElementById("stat-total").textContent = total;
            document.getElementById("stat-rate").textContent = `${rate}% done`;
            document.getElementById("stat-todo").textContent = data.tasks.todo;
            document.getElementById("stat-in-progress").textContent = data.tasks.in_progress;
            document.getElementById("stat-done").textContent = done;
        }
    } catch (_err) {
        setServiceChip("health-pill", "API: Offline", false);
        setServiceChip("ready-pill", "PostgreSQL: Unknown", false);
        showError("Unable to reach the backend service.");
    }
}

function getFilteredTasks() {
    const query = searchInput.value.trim().toLowerCase();
    return currentTasks.filter((task) => {
        const matchesStatus = activeFilter === "all" || task.status === activeFilter;
        const matchesQuery =
            !query ||
            task.title.toLowerCase().includes(query) ||
            task.description.toLowerCase().includes(query) ||
            String(task.id).includes(query);
        return matchesStatus && matchesQuery;
    });
}

function renderTasks() {
    const filtered = getFilteredTasks();
    visibleCountEl.textContent = String(filtered.length);

    if (!currentTasks.length) {
        taskListEl.innerHTML = `
            <div class="empty-state">
                <strong>No tasks recorded yet</strong>
                Create your first infrastructure or deployment task using the form on the left.
            </div>
        `;
        return;
    }

    if (!filtered.length) {
        taskListEl.innerHTML = `
            <div class="empty-state">
                <strong>No matching tasks</strong>
                Try switching the status filter or clearing your search query.
            </div>
        `;
        return;
    }

    taskListEl.innerHTML = filtered
        .map((task) => {
            const created = new Date(task.created_at).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
            });
            const descHtml = task.description
                ? `<p class="task-desc">${escapeHtml(task.description)}</p>`
                : "";
            return `
                <article class="task-row">
                    <div class="task-body">
                        <div class="task-title-line">
                            <span class="task-id">#${task.id}</span>
                            <h3 class="task-title">${escapeHtml(task.title)}</h3>
                        </div>
                        ${descHtml}
                        <div class="task-meta">Created ${escapeHtml(created)}</div>
                    </div>
                    <div class="task-controls">
                        <select class="inline-status status-${escapeHtml(task.status)}" data-action="status" data-id="${task.id}" aria-label="Change task status">
                            <option value="todo" ${task.status === "todo" ? "selected" : ""}>To Do</option>
                            <option value="in_progress" ${task.status === "in_progress" ? "selected" : ""}>In Progress</option>
                            <option value="done" ${task.status === "done" ? "selected" : ""}>Done</option>
                        </select>
                        <button type="button" class="btn btn-ghost" data-action="edit" data-id="${task.id}">Edit</button>
                        <button type="button" class="btn btn-ghost-danger" data-action="delete" data-id="${task.id}">Delete</button>
                    </div>
                </article>
            `;
        })
        .join("");
}

async function fetchTasks() {
    try {
        const res = await fetch("/api/tasks");
        if (!res.ok) {
            throw new Error("Failed to load tasks.");
        }
        currentTasks = await res.json();
        renderTasks();
    } catch (err) {
        showError(err.message);
    }
}

async function refreshAll() {
    clearError();
    await Promise.all([fetchStatus(), fetchTasks()]);
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();

    const id = taskIdInput.value;
    const payload = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        status: statusInput.value,
    };

    if (!payload.title) {
        showError("Task title is required.");
        return;
    }

    try {
        const url = id ? `/api/tasks/${id}` : "/api/tasks";
        const method = id ? "PUT" : "POST";
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            throw new Error(errBody.detail || "Unable to save task.");
        }

        resetForm();
        await refreshAll();
    } catch (err) {
        showError(err.message);
    }
});

cancelEditBtn.addEventListener("click", () => {
    clearError();
    resetForm();
});

refreshBtn.addEventListener("click", () => {
    refreshAll();
});

searchInput.addEventListener("input", () => {
    renderTasks();
});

filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
        filterTabs.forEach((btn) => btn.classList.remove("active"));
        tab.classList.add("active");
        activeFilter = tab.dataset.filter;
        renderTasks();
    });
});

taskListEl.addEventListener("change", async (event) => {
    const select = event.target.closest("select[data-action='status']");
    if (!select) return;

    clearError();
    const id = Number(select.dataset.id);
    try {
        const res = await fetch(`/api/tasks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: select.value }),
        });
        if (!res.ok) {
            throw new Error("Unable to update task status.");
        }
        await refreshAll();
    } catch (err) {
        showError(err.message);
    }
});

taskListEl.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = Number(button.dataset.id);

    if (action === "edit") {
        const task = currentTasks.find((item) => item.id === id);
        if (!task) return;
        taskIdInput.value = String(task.id);
        titleInput.value = task.title;
        descriptionInput.value = task.description;
        statusInput.value = task.status;
        formHeading.textContent = `Edit Task #${task.id}`;
        formEndpoint.textContent = `PUT /api/tasks/${task.id}`;
        submitBtn.textContent = "Save Changes";
        cancelEditBtn.classList.remove("hidden");
        titleInput.focus();
        return;
    }

    if (action === "delete") {
        clearError();
        try {
            const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
            if (!res.ok) {
                throw new Error("Unable to delete task.");
            }
            if (Number(taskIdInput.value) === id) {
                resetForm();
            }
            await refreshAll();
        } catch (err) {
            showError(err.message);
        }
    }
});

refreshAll();
