const form = document.getElementById("task-form");
const formHeading = document.getElementById("form-heading");
const taskIdInput = document.getElementById("task-id");
const titleInput = document.getElementById("task-title");
const descriptionInput = document.getElementById("task-description");
const statusInput = document.getElementById("task-status");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const refreshBtn = document.getElementById("refresh-btn");
const taskListEl = document.getElementById("task-list");
const alertBox = document.getElementById("alert-box");

const STATUS_LABELS = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
};

let currentTasks = [];

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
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
    formHeading.textContent = "Create Task";
    submitBtn.textContent = "Add Task";
    cancelEditBtn.classList.add("hidden");
}

function setPill(elementId, label, isOk) {
    const el = document.getElementById(elementId);
    el.textContent = label;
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

        setPill("health-pill", healthRes.ok ? "Health: OK" : "Health: Error", healthRes.ok);
        setPill("ready-pill", readyRes.ok ? "Database: Ready" : "Database: Unavailable", readyRes.ok);

        if (statusRes.ok) {
            const data = await statusRes.json();
            document.getElementById("env-badge").textContent = data.environment;
            document.getElementById("host-value").textContent = data.hostname;
            document.getElementById("uptime-value").textContent = `${data.uptime_seconds}s`;
            document.getElementById("stat-total").textContent = data.tasks.total;
            document.getElementById("stat-todo").textContent = data.tasks.todo;
            document.getElementById("stat-in-progress").textContent = data.tasks.in_progress;
            document.getElementById("stat-done").textContent = data.tasks.done;
        }
    } catch (_err) {
        setPill("health-pill", "Health: Offline", false);
        setPill("ready-pill", "Database: Unknown", false);
        showError("Unable to reach the backend service.");
    }
}

function renderTasks(tasks) {
    if (!tasks.length) {
        taskListEl.innerHTML = '<p class="empty-state">No tasks yet. Add your first DevOps task on the left.</p>';
        return;
    }

    taskListEl.innerHTML = tasks
        .map((task) => {
            const statusLabel = STATUS_LABELS[task.status] || task.status;
            const created = new Date(task.created_at).toLocaleString();
            const descHtml = task.description
                ? `<p class="task-desc">${escapeHtml(task.description)}</p>`
                : "";
            return `
                <article class="task-item">
                    <div class="task-content">
                        <h3 class="task-title">${escapeHtml(task.title)}</h3>
                        ${descHtml}
                        <div class="task-meta">
                            <span class="status-tag status-${escapeHtml(task.status)}">${escapeHtml(statusLabel)}</span>
                            <span>#${task.id}</span>
                            <span>${escapeHtml(created)}</span>
                        </div>
                    </div>
                    <div class="task-actions">
                        <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${task.id}">Edit</button>
                        <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${task.id}">Delete</button>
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
        renderTasks(currentTasks);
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
