const budgetForm = document.getElementById("budgetForm");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const budgetCards = document.getElementById("budgetCards");

const totalBudgetEl = document.getElementById("totalBudget");
const totalSpentEl = document.getElementById("totalSpent");
const totalRemainingEl = document.getElementById("totalRemaining");

const formHeading = document.getElementById("formHeading");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

let budgets = JSON.parse(localStorage.getItem("budgets")) || [];
let editBudgetId = null;

refreshUI();

budgetForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const category = categoryInput.value;
    const amount = Number(amountInput.value);

    if (!category || !amount || amount <= 0) {
        alert("Please enter valid budget details");
        return;
    }

    const duplicateCategory = budgets.find(function (budget) {
        return budget.category === category && budget.id !== editBudgetId;
    });

    if (duplicateCategory) {
        alert("Budget for this category already exists. Edit it instead.");
        return;
    }

    if (editBudgetId) {
        budgets = budgets.map(function (budget) {
            if (budget.id === editBudgetId) {
                return {
                    ...budget,
                    category: category,
                    amount: amount
                };
            }
            return budget;
        });
    } else {
        const newBudget = {
            id: Date.now(),
            category: category,
            amount: amount
        };

        budgets.push(newBudget);
    }

    saveBudgets();
    resetForm();
    refreshUI();
});

cancelEditBtn.addEventListener("click", function () {
    resetForm();
});

function getExpenses() {
    return JSON.parse(localStorage.getItem("expenses")) || [];
}

function saveBudgets() {
    localStorage.setItem("budgets", JSON.stringify(budgets));
}

function refreshUI() {
    renderBudgetCards();
    updateSummary();
}

function renderBudgetCards() {
    budgetCards.innerHTML = "";

    if (budgets.length === 0) {
        budgetCards.innerHTML = `
            <p class="empty-text">No budgets added yet. Add your first budget above.</p>
        `;
        return;
    }

    budgets.forEach(function (budget) {
        const spent = getSpentForCategory(budget.category);
        const remaining = budget.amount - spent;
        const percentage = budget.amount > 0 ? (spent / budget.amount) * 100 : 0;

        let statusClass = "status-safe";
        let fillClass = "fill-safe";
        let warningClass = "warning-safe";
        let statusText = "On Track";
        let warningText = "You are within your budget.";

        if (percentage >= 100) {
            statusClass = "status-danger";
            fillClass = "fill-danger";
            warningClass = "warning-danger";
            statusText = "Exceeded";
            warningText = `Budget exceeded by ₹${Math.abs(remaining).toLocaleString("en-IN")}`;
        } else if (percentage >= 80) {
            statusClass = "status-warning";
            fillClass = "fill-warning";
            warningClass = "warning-warning";
            statusText = "Near Limit";
            warningText = `Warning: Only ₹${remaining.toLocaleString("en-IN")} left`;
        }

        const card = document.createElement("div");
        card.classList.add("budget-card");

        card.innerHTML = `
            <div class="budget-top">
                <div class="budget-title">${escapeHtml(budget.category)}</div>
                <div class="status-pill ${statusClass}">${statusText}</div>
            </div>

            <div class="budget-values">
                <div class="value-box">
                    <span>Budget</span>
                    <strong>₹${budget.amount.toLocaleString("en-IN")}</strong>
                </div>

                <div class="value-box">
                    <span>Spent</span>
                    <strong>₹${spent.toLocaleString("en-IN")}</strong>
                </div>

                <div class="value-box">
                    <span>Remaining</span>
                    <strong>₹${remaining.toLocaleString("en-IN")}</strong>
                </div>
            </div>

            <div class="progress-wrap">
                <div class="progress-label">
                    <span>Usage</span>
                    <span>${Math.min(percentage, 100).toFixed(0)}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill ${fillClass}" style="width:${Math.min(percentage, 100)}%"></div>
                </div>
            </div>

            <div class="warning-text ${warningClass}">
                ${warningText}
            </div>

            <div class="card-actions">
                <button class="edit-btn" onclick="editBudget(${budget.id})">Edit</button>
                <button class="delete-btn" onclick="deleteBudget(${budget.id})">Delete</button>
            </div>
        `;

        budgetCards.appendChild(card);
    });
}

function getSpentForCategory(category) {
    const expenses = getExpenses();

    return expenses.reduce(function (sum, expense) {
        if (expense.category === category) {
            return sum + Number(expense.amount);
        }
        return sum;
    }, 0);
}

function updateSummary() {
    const expenses = getExpenses();

    const totalBudget = budgets.reduce(function (sum, budget) {
        return sum + Number(budget.amount);
    }, 0);

    const totalSpent = budgets.reduce(function (sum, budget) {
        return sum + getSpentForCategory(budget.category);
    }, 0);

    const totalRemaining = totalBudget - totalSpent;

    totalBudgetEl.textContent = `₹${totalBudget.toLocaleString("en-IN")}`;
    totalSpentEl.textContent = `₹${totalSpent.toLocaleString("en-IN")}`;
    totalRemainingEl.textContent = `₹${totalRemaining.toLocaleString("en-IN")}`;
}

function editBudget(id) {
    const budget = budgets.find(function (item) {
        return item.id === id;
    });

    if (!budget) return;

    categoryInput.value = budget.category;
    amountInput.value = budget.amount;

    editBudgetId = id;
    formHeading.textContent = "Edit Budget";
    submitBtn.textContent = "Update Budget";
    cancelEditBtn.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function resetForm() {
    budgetForm.reset();
    editBudgetId = null;
    formHeading.textContent = "Add New Budget";
    submitBtn.textContent = "Add Budget";
    cancelEditBtn.classList.add("hidden");
}

function deleteBudget(id) {
    budgets = budgets.filter(function (budget) {
        return budget.id !== id;
    });

    if (editBudgetId === id) {
        resetForm();
    }

    saveBudgets();
    refreshUI();
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}