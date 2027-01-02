(function () {
  "use strict";

  var STORAGE_KEY = "mihwar-qaimat-alwajibat";
  var form = document.getElementById("add-form");
  var errorEl = document.getElementById("form-error");
  var listEl = document.getElementById("task-list");
  var emptyState = document.getElementById("empty-state");
  var listCount = document.getElementById("list-count");
  var clearDoneBtn = document.getElementById("clear-done");
  var filterBtns = document.querySelectorAll(".filter-btn");

  var tasks = loadTasks();
  var currentFilter = "all";

  function loadTasks() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch (e) {
      return [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {}
  }

  function makeEl(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function dueStatus(due) {
    if (!due) return { text: "بدون موعد", cls: "" };
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var d = new Date(due + "T00:00:00");
    var diff = Math.round((d - today) / 86400000);
    if (diff < 0) return { text: "متأخر " + Math.abs(diff) + " يوم", cls: "overdue" };
    if (diff === 0) return { text: "اليوم", cls: "soon" };
    if (diff === 1) return { text: "غداً", cls: "soon" };
    if (diff <= 3) return { text: "بعد " + diff + " أيام", cls: "soon" };
    return { text: "موعد: " + due, cls: "" };
  }

  function filteredTasks() {
    if (currentFilter === "pending") {
      return tasks.map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return !x.t.done; });
    }
    if (currentFilter === "done") {
      return tasks.map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return x.t.done; });
    }
    return tasks.map(function (t, i) { return { t: t, i: i }; });
  }

  function render() {
    listEl.innerHTML = "";
    var items = filteredTasks();

    var pending = 0;
    for (var p = 0; p < tasks.length; p++) if (!tasks[p].done) pending++;

    if (!tasks.length) {
      emptyState.hidden = false;
      listCount.textContent = "لا توجد واجبات بعد.";
      return;
    }

    emptyState.hidden = items.length > 0;
    listCount.textContent = pending + " قيد التنفيذ من أصل " + tasks.length;

    if (!items.length) {
      emptyState.hidden = false;
      emptyState.innerHTML = "<p>ماكو واجبات بهالتصنيف.</p>";
      return;
    }

    emptyState.innerHTML = "<p>ما أضفت أي واجب لحد الآن.</p>";

    // Sort: pending first, then by due date
    items.sort(function (a, b) {
      if (a.t.done !== b.t.done) return a.t.done ? 1 : -1;
      if (a.t.due && b.t.due) return a.t.due < b.t.due ? -1 : 1;
      if (a.t.due) return -1;
      if (b.t.due) return 1;
      return 0;
    });

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var t = item.t;
      var idx = item.i;

      var row = makeEl("div", "task-row" + (t.done ? " done" : ""));

      var check = document.createElement("input");
      check.type = "checkbox";
      check.className = "task-check";
      check.checked = !!t.done;
      check.setAttribute("data-idx", String(idx));
      row.appendChild(check);

      var info = makeEl("div", "task-info");
      info.appendChild(makeEl("div", "task-title", t.title));

      var metaParts = [];
      if (t.subject) metaParts.push(t.subject);
      var ds = dueStatus(t.due);
      if (ds.text) metaParts.push(ds.text);

      var meta = makeEl("div", "task-meta" + (ds.cls ? " " + ds.cls : ""), metaParts.join(" · "));
      info.appendChild(meta);
      row.appendChild(info);

      var delBtn = makeEl("button", "task-delete", "×");
      delBtn.type = "button";
      delBtn.setAttribute("data-idx", String(idx));
      delBtn.title = "حذف";
      row.appendChild(delBtn);

      listEl.appendChild(row);
    }

    var checks = listEl.querySelectorAll(".task-check");
    for (var c = 0; c < checks.length; c++) {
      checks[c].addEventListener("change", onToggle);
    }
    var dels = listEl.querySelectorAll(".task-delete");
    for (var d = 0; d < dels.length; d++) {
      dels[d].addEventListener("click", onDelete);
    }
  }

  function onToggle(e) {
    var idx = Number(e.currentTarget.getAttribute("data-idx"));
    if (isNaN(idx) || idx < 0 || idx >= tasks.length) return;
    tasks[idx].done = !!e.currentTarget.checked;
    saveTasks();
    render();
  }

  function onDelete(e) {
    var idx = Number(e.currentTarget.getAttribute("data-idx"));
    if (isNaN(idx) || idx < 0 || idx >= tasks.length) return;
    tasks.splice(idx, 1);
    saveTasks();
    render();
  }

  function onSubmit(e) {
    e.preventDefault();
    e.stopPropagation();
    errorEl.textContent = "";

    var title = (document.getElementById("task-title").value || "").trim();
    var subject = (document.getElementById("task-subject").value || "").trim();
    var due = document.getElementById("task-due").value || "";

    if (!title) {
      errorEl.textContent = "يرجى إدخال عنوان الواجب.";
      return false;
    }

    tasks.push({ title: title, subject: subject, due: due, done: false });
    saveTasks();
    form.reset();
    render();
    return false;
  }

  function onClearDone() {
    var before = tasks.length;
    tasks = tasks.filter(function (t) { return !t.done; });
    if (tasks.length === before) return;
    saveTasks();
    render();
  }

  function onFilterClick(e) {
    var f = e.currentTarget.getAttribute("data-filter");
    currentFilter = f;
    for (var i = 0; i < filterBtns.length; i++) {
      filterBtns[i].className = "filter-btn" + (filterBtns[i].getAttribute("data-filter") === f ? " active" : "");
    }
    render();
  }

  if (form) form.addEventListener("submit", onSubmit);
  if (clearDoneBtn) clearDoneBtn.addEventListener("click", onClearDone);
  for (var i = 0; i < filterBtns.length; i++) {
    filterBtns[i].addEventListener("click", onFilterClick);
  }

  render();
})();