// CRUD centralizado: tenta API e faz fallback para localStorage
const API_URL = "https://api-to-do-list-s77u.onrender.com/tarefas";
const STORAGE_KEY = "todo_tasks_v1";

// Elementos DOM
const form = document.getElementById("todo-form");
const inputTitle = document.getElementById("title");
const inputDesc = document.getElementById("description");
const listEl = document.getElementById("todo-list");

document.addEventListener("DOMContentLoaded", () => {
  loadAndRender();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = inputTitle.value.trim();
  const description = inputDesc.value.trim();
  if (!title) return;
  await createTask({ title, description });
  inputTitle.value = "";
  inputDesc.value = "";
});

async function loadAndRender() {
  const tasks = await fetchTasks();
  renderTasks(tasks);
}

async function fetchTasks() {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("API GET falhou");
    const data = await res.json();
    saveLocal(data);
    return data;
  } catch (err) {
    return loadLocal();
  }
}

async function createTask(payload) {
  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("API POST falhou");
    const created = await res.json();
    const tasks = [created, ...loadLocal()];
    saveLocal(tasks);
    renderTasks(tasks);
    return created;
  } catch (err) {
    const tasks = loadLocal();
    const localTask = {
      id: Date.now(),
      title: payload.title,
      description: payload.description || "",
      completed: false,
    };
    tasks.unshift(localTask);
    saveLocal(tasks);
    renderTasks(tasks);
    return localTask;
  }
}

async function updateTask(id, updates) {
  try {
    const res = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error("API PUT falhou");
    const updated = await res.json();
    const tasks = loadLocal().map((t) => (t.id === updated.id ? updated : t));
    saveLocal(tasks);
    renderTasks(tasks);
    return updated;
  } catch (err) {
    const tasks = loadLocal().map((t) =>
      t.id === id ? { ...t, ...updates } : t,
    );
    saveLocal(tasks);
    renderTasks(tasks);
    return tasks.find((t) => t.id === id);
  }
}

async function toggleComplete(id, checked) {
  return updateTask(id, { completed: checked });
}

async function deleteTask(id) {
  try {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("API DELETE falhou");
    const tasks = loadLocal().filter((t) => t.id !== id);
    saveLocal(tasks);
    renderTasks(tasks);
  } catch (err) {
    const tasks = loadLocal().filter((t) => t.id !== id);
    saveLocal(tasks);
    renderTasks(tasks);
  }
}

function saveLocal(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks || []));
}

function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function renderTasks(tasks) {
  listEl.innerHTML = "";
  if (!tasks || tasks.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Nenhuma tarefa encontrada.";
    empty.style.color = "var(--muted)";
    listEl.appendChild(empty);
    return;
  }

  tasks.forEach((task) => {
    const li = document.createElement("li");
    const label = document.createElement("label");
    label.className = task.completed ? "done" : "";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = !!task.completed;
    checkbox.addEventListener("change", () =>
      toggleComplete(task.id, checkbox.checked),
    );

    const title = document.createElement("strong");
    title.textContent = task.title;
    title.style.marginLeft = "8px";

    const desc = document.createElement("div");
    desc.textContent = task.description || "";
    desc.style.fontSize = "0.95rem";
    desc.style.color = "var(--muted)";
    desc.style.marginTop = "6px";

    const meta = document.createElement("div");
    meta.style.display = "flex";
    meta.style.justifyContent = "space-between";
    meta.style.alignItems = "center";

    const left = document.createElement("div");
    left.appendChild(checkbox);
    left.appendChild(title);

    const actions = document.createElement("div");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Editar";
    editBtn.style.marginRight = "8px";
    editBtn.style.background = "transparent";
    editBtn.style.border = "none";
    editBtn.style.color = "var(--accent-2)";
    editBtn.style.cursor = "pointer";
    editBtn.addEventListener("click", async () => {
      const newTitle = prompt("Editar título:", task.title);
      if (newTitle === null) return; // cancelado
      const newDesc = prompt(
        "Editar descrição (opcional):",
        task.description || "",
      );
      await updateTask(task.id, {
        title: (newTitle || "").trim(),
        description:
          newDesc == null ? task.description : (newDesc || "").trim(),
      });
    });

    const delBtn = document.createElement("button");
    delBtn.textContent = "Excluir";
    delBtn.style.background = "transparent";
    delBtn.style.color = "var(--accent-2)";
    delBtn.style.border = "none";
    delBtn.style.cursor = "pointer";
    delBtn.addEventListener("click", () => {
      if (confirm("Remover esta tarefa?")) deleteTask(task.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    meta.appendChild(left);
    meta.appendChild(actions);

    label.appendChild(meta);
    if (task.description) label.appendChild(desc);

    li.appendChild(label);
    listEl.appendChild(li);
  });
}
