/* Pure tracker rules shared by the browser app and Node's built-in test runner. */
(function (root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  else root.SpendwiseCore = core;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Other'];

  function isValidDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function validateExpense(expense) {
    const errors = {};
    const amount = Number(expense.amount);
    if (expense.amount === '' || !Number.isFinite(amount) || amount <= 0) errors.amount = 'Enter an amount greater than zero.';
    if (typeof expense.description !== 'string' || !expense.description.trim()) errors.description = 'Add a short description.';
    if (!CATEGORIES.includes(expense.category)) errors.category = 'Choose a category.';
    if (!isValidDate(expense.date)) errors.date = 'Choose a valid date.';
    return errors;
  }

  function summarizeExpenses(expenses, now = new Date()) {
    const categoryTotals = Object.fromEntries(CATEGORIES.map((category) => [category, 0]));
    let total = 0;
    let monthTotal = 0;
    for (const expense of expenses) {
      const amount = Number(expense.amount);
      total += amount;
      categoryTotals[expense.category] += amount;
      const date = new Date(`${expense.date}T00:00:00`);
      if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) monthTotal += amount;
    }
    return { total, monthTotal, transactionCount: expenses.length, categoryTotals };
  }

  function filterAndSortExpenses(expenses, category = 'all', newestFirst = true) {
    return expenses.filter((expense) => category === 'all' || expense.category === category)
      .slice()
      .sort((a, b) => (new Date(`${a.date}T00:00:00`) - new Date(`${b.date}T00:00:00`)) * (newestFirst ? -1 : 1));
  }

  function upsertExpense(expenses, expense) {
    const exists = expenses.some((item) => item.id === expense.id);
    return exists ? expenses.map((item) => item.id === expense.id ? { ...expense } : item) : [...expenses, { ...expense }];
  }

  function removeExpense(expenses, id) {
    return expenses.filter((item) => item.id !== id);
  }

  return { CATEGORIES, isValidDate, validateExpense, summarizeExpenses, filterAndSortExpenses, upsertExpense, removeExpense };
});
