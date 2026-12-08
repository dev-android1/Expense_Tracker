# Spendwise — Personal Expense Tracker

Spendwise is a responsive, browser-only expense tracker built with HTML, CSS, and vanilla JavaScript. It keeps expense data in your browser’s LocalStorage, so there is no server, account, API key, or paid service to set up.

## Features

- Dashboard totals for all expenses, current-month spending, and transaction count
- Spending breakdown by Food, Travel, Shopping, Bills, Entertainment, and Other
- Add, edit, and delete expenses with amount, category, description, and date
- Expense history with category filtering and newest/oldest date sorting
- Form validation, delete confirmation, and success or error notifications
- Responsive layout for desktop, tablet, and mobile screens
- LocalStorage persistence across refreshes

## Run locally

1. Download or clone this project.
2. Open `index.html` in a current browser.
3. Choose **Add expense** to record your first transaction.

No build step or dependencies are required. Expense data stays in the browser profile on the device where it was entered. The app formats amounts using the browser’s locale with USD as the currency.

## Run the tests

Node.js 18 or newer is needed only for the built-in unit tests; the app itself does not require Node.

```sh
node --test tests/tracker-core.test.js
```

## Project files

- `index.html` — accessible app structure and form
- `styles.css` — responsive dashboard and dialog styling
- `app.js` — expense management, calculations, validation, and persistence

## Data storage

Expenses are stored under the `spendwise.expenses.v1` key in browser LocalStorage. Clearing site data for the local file removes saved expenses.
