'use strict';

const STORAGE_KEY = 'pjjui-todos';

let todos = [];
let filter = 'all';

// --- DOM refs ---
const input       = document.getElementById('todoInput');
const addBtn      = document.getElementById('addBtn');
const list        = document.getElementById('todoList');
const emptyState  = document.getElementById('emptyState');
const taskCount   = document.getElementById('taskCount');
const appFooter   = document.getElementById('appFooter');
const clearBtn    = document.getElementById('clearCompleted');
const remaining   = document.getElementById('remainingCount');
const filterBtns  = document.querySelectorAll('.filter-btn');

// --- Persistence ---
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    todos = raw ? JSON.parse(raw) : [];
  } catch {
    todos = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// --- Model ---
function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  todos.push({ id: Date.now(), text: trimmed, done: false });
  save();
  render();
}

function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) { todo.done = !todo.done; save(); render(); }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  save();
  render();
}

function updateText(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) { deleteTodo(id); return; }
  const todo = todos.find(t => t.id === id);
  if (todo) { todo.text = trimmed; save(); }
}

function clearCompleted() {
  todos = todos.filter(t => !t.done);
  save();
  render();
}

// --- Render ---
function filteredTodos() {
  if (filter === 'active')    return todos.filter(t => !t.done);
  if (filter === 'completed') return todos.filter(t =>  t.done);
  return todos;
}

function render() {
  const visible = filteredTodos();
  const activeCount = todos.filter(t => !t.done).length;
  const completedCount = todos.filter(t => t.done).length;

  // Header count
  const total = todos.length;
  taskCount.textContent = `${total} ${total === 1 ? 'task' : 'tasks'}`;

  // Footer
  if (total > 0) {
    appFooter.style.display = 'flex';
    remaining.textContent = `${activeCount} ${activeCount === 1 ? 'item' : 'items'} left`;
    clearBtn.style.visibility = completedCount > 0 ? 'visible' : 'hidden';
  } else {
    appFooter.style.display = 'none';
  }

  // Clear existing items (keep emptyState node)
  Array.from(list.children).forEach(child => {
    if (child !== emptyState) list.removeChild(child);
  });

  if (visible.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }
  emptyState.style.display = 'none';

  visible.forEach(todo => {
    const li = createItem(todo);
    list.appendChild(li);
  });
}

function createItem(todo) {
  const li = document.createElement('li');
  li.className = 'todo-item' + (todo.done ? ' done' : '');
  li.dataset.id = todo.id;

  // Checkbox
  const checkbox = document.createElement('button');
  checkbox.className = 'todo-checkbox';
  checkbox.setAttribute('aria-label', todo.done ? 'Mark incomplete' : 'Mark complete');
  checkbox.addEventListener('click', () => toggleTodo(todo.id));

  // Label (contenteditable for inline editing)
  const label = document.createElement('span');
  label.className = 'todo-label';
  label.textContent = todo.text;
  label.setAttribute('contenteditable', 'false');
  label.setAttribute('title', 'Double-click to edit');

  label.addEventListener('dblclick', () => {
    if (todo.done) return;
    label.setAttribute('contenteditable', 'true');
    label.focus();
    // Move cursor to end
    const range = document.createRange();
    range.selectNodeContents(label);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });

  label.addEventListener('blur', () => {
    label.setAttribute('contenteditable', 'false');
    updateText(todo.id, label.textContent);
    render();
  });

  label.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); label.blur(); }
    if (e.key === 'Escape') {
      label.textContent = todo.text;
      label.blur();
    }
  });

  // Delete button
  const del = document.createElement('button');
  del.className = 'delete-btn';
  del.setAttribute('aria-label', 'Delete task');
  del.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"></path>
    <path d="M10 11v6M14 11v6"></path>
    <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"></path>
  </svg>`;
  del.addEventListener('click', () => deleteTodo(todo.id));

  li.append(checkbox, label, del);
  return li;
}

// --- Events ---
addBtn.addEventListener('click', () => {
  addTodo(input.value);
  input.value = '';
  input.focus();
});

input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    addTodo(input.value);
    input.value = '';
  }
});

clearBtn.addEventListener('click', clearCompleted);

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

// --- Init ---
load();
render();
