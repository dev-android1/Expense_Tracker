/* Spendwise keeps all expense data in this browser; no network requests are made. */
(() => {
  'use strict';

  const STORAGE_KEY = 'spendwise.expenses.v1';
  const { CATEGORIES, isValidDate, validateExpense, summarizeExpenses, filterAndSortExpenses, upsertExpense, removeExpense } = window.SpendwiseCore;
  const CATEGORY_STYLE = {
    Food: { color: '#ed9b52', bg: '#fff1e4', icon: '⌂' },
    Travel: { color: '#5e9cda', bg: '#eaf3fc', icon: '↗' },
    Shopping: { color: '#a481df', bg: '#f1ebfb', icon: '◇' },
    Bills: { color: '#55a88b', bg: '#e8f5ef', icon: '▤' },
    Entertainment: { color: '#e27690', bg: '#fcecf0', icon: '♫' },
    Other: { color: '#8d92a1', bg: '#eff0f3', icon: '·' }
  };
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    total: $('#total-expenses'), month: $('#month-expenses'), count: $('#transaction-count'),
    monthName: $('#month-name'), breakdown: $('#category-breakdown'), rows: $('#expense-rows'),
    empty: $('#empty-state'), filter: $('#category-filter'), resultCount: $('#result-count'),
    sort: $('#sort-date'), sortIndicator: $('#sort-indicator'), dialog: $('#expense-dialog'),
    form: $('#expense-form'), id: $('#expense-id'), amount: $('#amount'), description: $('#description'),
    category: $('#category'), date: $('#date'), title: $('#dialog-title'), save: $('#save-expense')
  };

  let expenses = loadExpenses();
  let newestFirst = true;

  function loadExpenses() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(saved)) return [];
      return saved.filter((item) => item && typeof item.id === 'string' && Number.isFinite(Number(item.amount)) && Number(item.amount) > 0 &&
        CATEGORIES.includes(item.category) && typeof item.description === 'string' && isValidDate(item.date));
    } catch (error) {
      console.warn('Could not read saved expenses:', error);
      return [];
    }
  }

  function saveExpenses() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
      return true;
    } catch (error) {
      showToast('Could not save expenses. Check your browser storage.', 'error');
      return false;
    }
  }

  function formatMoney(amount) {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(Number(amount) || 0);
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${date}T00:00:00`));
  }

  function localDateInputValue(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function render() {
    const now = new Date();
    const summary = summarizeExpenses(expenses, now);
    elements.total.textContent = formatMoney(summary.total);
    elements.month.textContent = formatMoney(summary.monthTotal);
    elements.count.textContent = String(summary.transactionCount);
    elements.monthName.textContent = now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    renderCategories();
    renderTable();
  }

  function renderCategories() {
    const totals = summarizeExpenses(expenses).categoryTotals;
    const max = Math.max(...Object.values(totals), 0);
    const used = CATEGORIES.filter((category) => totals[category] > 0);
    if (!used.length) {
      elements.breakdown.innerHTML = '<div class="category-empty">Your category breakdown will appear after your first expense.</div>';
      return;
    }
    elements.breakdown.innerHTML = used.map((category) => {
      const style = CATEGORY_STYLE[category];
      const width = max ? (totals[category] / max) * 100 : 0;
      return `<div class="category-item"><div class="category-meta"><span class="category-name"><i class="category-color" style="background:${style.color}"></i>${category}</span><span class="category-value">${formatMoney(totals[category])}</span></div><div class="category-bar"><div class="category-fill" style="width:${width}%;background:${style.color}"></div></div></div>`;
    }).join('');
  }

  function renderTable() {
    const visible = filterAndSortExpenses(expenses, elements.filter.value, newestFirst);
    elements.rows.innerHTML = visible.map((expense) => {
      const style = CATEGORY_STYLE[expense.category];
      return `<tr><td><span class="expense-description"><i class="transaction-mark" style="background:${style.bg};color:${style.color}">${style.icon}</i>${escapeHtml(expense.description)}</span></td><td><span class="category-chip" style="background:${style.bg};color:${style.color}"><i class="chip-dot" style="background:${style.color}"></i>${expense.category}</span></td><td class="date-cell">${formatDate(expense.date)}</td><td class="amount-cell">${formatMoney(expense.amount)}</td><td><div class="row-actions"><button class="row-action" type="button" data-action="edit" data-id="${escapeHtml(expense.id)}" aria-label="Edit ${escapeHtml(expense.description)}">✎</button><button class="row-action" type="button" data-action="delete" data-id="${escapeHtml(expense.id)}" aria-label="Delete ${escapeHtml(expense.description)}">×</button></div></td></tr>`;
    }).join('');
    const hasRows = visible.length > 0;
    elements.empty.classList.toggle('visible', !hasRows);
    elements.rows.closest('.table-wrap').style.display = hasRows ? '' : 'none';
    elements.resultCount.textContent = `${visible.length} ${visible.length === 1 ? 'transaction' : 'transactions'}`;
  }

  function populateCategories() {
    const options = CATEGORIES.map((category) => `<option value="${category}">${category}</option>`).join('');
    elements.category.innerHTML = options;
    elements.filter.insertAdjacentHTML('beforeend', options);
  }

  function clearErrors() {
    document.querySelectorAll('.field-error').forEach((node) => { node.textContent = ''; });
    document.querySelectorAll('#expense-form .input-invalid').forEach((node) => node.classList.remove('input-invalid'));
  }

  function setError(field, message) {
    $(`#${field}-error`).textContent = message;
    $(`#${field}`).classList.add('input-invalid');
  }

  function validateForm() {
    clearErrors();
    const errors = validateExpense({ amount: elements.amount.value, description: elements.description.value, category: elements.category.value, date: elements.date.value });
    Object.entries(errors).forEach(([field, message]) => setError(field, message));
    return Object.keys(errors).length === 0;
  }

  function openDialog(expense = null) {
    elements.form.reset(); clearErrors();
    elements.id.value = expense?.id || '';
    elements.title.textContent = expense ? 'Edit expense' : 'Add expense';
    elements.save.textContent = expense ? 'Save changes' : 'Save expense';
    if (expense) {
      elements.amount.value = expense.amount;
      elements.description.value = expense.description;
      elements.category.value = expense.category;
      elements.date.value = expense.date;
    } else {
      elements.category.value = CATEGORIES[0];
      elements.date.value = localDateInputValue();
    }
    elements.dialog.showModal();
    elements.amount.focus();
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast${type === 'error' ? ' error' : ''}`;
    toast.textContent = message;
    $('#toast-region').append(toast);
    window.setTimeout(() => toast.remove(), 3600);
  }

  function submitExpense(event) {
    event.preventDefault();
    if (!validateForm()) {
      showToast('Please fix the highlighted fields.', 'error');
      return;
    }
    const existingId = elements.id.value;
    const expense = {
      id: existingId || (window.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`),
      amount: Math.round(Number(elements.amount.value) * 100) / 100,
      category: elements.category.value,
      description: elements.description.value.trim(),
      date: elements.date.value
    };
    const previous = expenses.slice();
    expenses = upsertExpense(expenses, expense);
    if (!saveExpenses()) { expenses = previous; return; }
    elements.dialog.close();
    render();
    showToast(existingId ? 'Expense updated successfully.' : 'Expense added successfully.');
  }

  function deleteExpense(id) {
    const expense = expenses.find((item) => item.id === id);
    if (!expense || !window.confirm(`Delete “${expense.description}”? This cannot be undone.`)) return;
    const previous = expenses.slice();
    expenses = removeExpense(expenses, id);
    if (!saveExpenses()) { expenses = previous; return; }
    render();
    showToast('Expense deleted.');
  }

  function handleTableAction(event) {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const expense = expenses.find((item) => item.id === button.dataset.id);
    if (button.dataset.action === 'edit' && expense) openDialog(expense);
    if (button.dataset.action === 'delete') deleteExpense(button.dataset.id);
  }

  function initialize() {
    populateCategories();
    $('#today-label').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());
    $('#add-expense-top').addEventListener('click', () => openDialog());
    $('#add-expense-history').addEventListener('click', () => openDialog());
    $('#empty-add').addEventListener('click', () => openDialog());
    $('#close-dialog').addEventListener('click', () => elements.dialog.close());
    $('#cancel-dialog').addEventListener('click', () => elements.dialog.close());
    elements.form.addEventListener('submit', submitExpense);
    elements.rows.addEventListener('click', handleTableAction);
    elements.filter.addEventListener('change', renderTable);
    elements.sort.addEventListener('click', () => {
      newestFirst = !newestFirst;
      elements.sortIndicator.textContent = newestFirst ? '↓' : '↑';
      elements.sort.setAttribute('aria-label', `Sort by date, ${newestFirst ? 'newest' : 'oldest'} first`);
      renderTable();
    });
    elements.dialog.addEventListener('click', (event) => {
      if (event.target === elements.dialog) elements.dialog.close();
    });
    render();
  }

  initialize();
})();
