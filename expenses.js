const expenseForm = document.getElementById("expenseForm");
const expenseTableBody = document.getElementById("expenseTableBody");
const totalExpensesEl = document.getElementById("totalExpenses");
const monthlyExpensesEl = document.getElementById("monthlyExpenses");
const totalEntriesEl = document.getElementById("totalEntries");
const chartContainer = document.getElementById("chartContainer");

const titleInput = document.getElementById("title");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const searchInput = document.getElementById("searchInput");
const filterCategory = document.getElementById("filterCategory");
const exportBtn = document.getElementById("exportBtn");

const formHeading = document.getElementById("formHeading");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

let expenses = JSON.parse(localStorage.getItem("expenses")) || [];
let editExpenseId = null;
let pieChart = null;

dateInput.value = new Date().toISOString().split("T")[0];

displayExpenses();
updateSummary();
renderBarChart();
renderPieChart();

expenseForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const title = titleInput.value.trim();
    const amount = amountInput.value.trim();
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!title || !amount || !category || !date) {
        alert("Please fill all fields");
        return;
    }

    if (editExpenseId) {
        expenses = expenses.map(function (expense) {
            if (expense.id === editExpenseId) {
                return {
                    ...expense,
                    title: title,
                    amount: Number(amount),
                    category: category,
                    date: date
                };
            }
            return expense;
        });
    } else {
        const expense = {
            id: Date.now(),
            title: title,
            amount: Number(amount),
            category: category,
            date: date
        };

        expenses.push(expense);
    }

    saveExpenses();
    resetForm();
    refreshUI();
});

cancelEditBtn.addEventListener("click", function () {
    resetForm();
});

searchInput.addEventListener("input", function () {
    displayExpenses();
});

filterCategory.addEventListener("change", function () {
    displayExpenses();
});

exportBtn.addEventListener("click", function () {
    exportToCSV();
});

function saveExpenses() {
    localStorage.setItem("expenses", JSON.stringify(expenses));
}

function refreshUI() {
    displayExpenses();
    updateSummary();
    renderBarChart();
    renderPieChart();
}

function getFilteredExpenses() {
    const searchValue = searchInput.value.toLowerCase().trim();
    const selectedCategory = filterCategory.value;

    return expenses.filter(function (expense) {
        const matchesTitle = expense.title.toLowerCase().includes(searchValue);
        const matchesCategory =
            selectedCategory === "All" || expense.category === selectedCategory;

        return matchesTitle && matchesCategory;
    });
}

function displayExpenses() {
    expenseTableBody.innerHTML = "";

    const filteredExpenses = getFilteredExpenses();

    if (filteredExpenses.length === 0) {
        expenseTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-text">No matching expenses found.</td>
            </tr>
        `;
        return;
    }

    [...filteredExpenses].reverse().forEach(function (expense) {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHtml(expense.title)}</td>
            <td>${escapeHtml(expense.category)}</td>
            <td>${formatDate(expense.date)}</td>
            <td class="amount">₹${expense.amount.toLocaleString("en-IN")}</td>
            <td>
                <div class="action-buttons">
                    <button class="edit-btn" onclick="editExpense(${expense.id})">Edit</button>
                    <button class="delete-btn" onclick="deleteExpense(${expense.id})">Delete</button>
                </div>
            </td>
        `;

        expenseTableBody.appendChild(row);
    });
}

function editExpense(id) {
    const expense = expenses.find(function (item) {
        return item.id === id;
    });

    if (!expense) return;

    titleInput.value = expense.title;
    amountInput.value = expense.amount;
    categoryInput.value = expense.category;
    dateInput.value = expense.date;

    editExpenseId = id;
    formHeading.textContent = "Edit Expense";
    submitBtn.textContent = "Update Expense";
    cancelEditBtn.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function resetForm() {
    expenseForm.reset();
    editExpenseId = null;
    formHeading.textContent = "Add New Expense";
    submitBtn.textContent = "Add Expense";
    cancelEditBtn.classList.add("hidden");
    dateInput.value = new Date().toISOString().split("T")[0];
}

function deleteExpense(id) {
    expenses = expenses.filter(function (expense) {
        return expense.id !== id;
    });

    if (editExpenseId === id) {
        resetForm();
    }

    saveExpenses();
    refreshUI();
}

function updateSummary() {
    const total = expenses.reduce(function (sum, expense) {
        return sum + expense.amount;
    }, 0);

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyTotal = expenses.reduce(function (sum, expense) {
        const expenseDate = new Date(expense.date);
        const sameMonth =
            expenseDate.getMonth() === currentMonth &&
            expenseDate.getFullYear() === currentYear;

        return sameMonth ? sum + expense.amount : sum;
    }, 0);

    totalExpensesEl.textContent = `₹${total.toLocaleString("en-IN")}`;
    monthlyExpensesEl.textContent = `₹${monthlyTotal.toLocaleString("en-IN")}`;
    totalEntriesEl.textContent = expenses.length;
}

function renderBarChart() {
    chartContainer.innerHTML = "";

    if (expenses.length === 0) {
        chartContainer.innerHTML = `<p class="empty-text">No chart data available.</p>`;
        return;
    }

    const categoryTotals = getCategoryTotals();
    const maxAmount = Math.max(...Object.values(categoryTotals));

    Object.keys(categoryTotals).forEach(function (category) {
        const amount = categoryTotals[category];
        const percentage = (amount / maxAmount) * 100;

        const chartRow = document.createElement("div");
        chartRow.classList.add("chart-row");

        chartRow.innerHTML = `
            <div class="chart-top">
                <span>${escapeHtml(category)}</span>
                <span>₹${amount.toLocaleString("en-IN")}</span>
            </div>
            <div class="bar-bg">
                <div class="bar-fill" style="width:${percentage}%"></div>
            </div>
        `;

        chartContainer.appendChild(chartRow);
    });
}

function renderPieChart() {
    const canvas = document.getElementById("expensePieChart");

    const categoryTotals = getCategoryTotals();
    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    if (pieChart) {
        pieChart.destroy();
    }

    if (labels.length === 0) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }

    pieChart = new Chart(canvas, {
        type: "pie",
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    "#2f855a",
                    "#48bb78",
                    "#68d391",
                    "#9ae6b4",
                    "#38a169",
                    "#276749"
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

function getCategoryTotals() {
    const categoryTotals = {};

    expenses.forEach(function (expense) {
        if (categoryTotals[expense.category]) {
            categoryTotals[expense.category] += expense.amount;
        } else {
            categoryTotals[expense.category] = expense.amount;
        }
    });

    return categoryTotals;
}

function exportToCSV() {
    if (expenses.length === 0) {
        alert("No expenses to export");
        return;
    }

    let csv = "Title,Category,Date,Amount\n";

    expenses.forEach(function (expense) {
        const row = [
            `"${expense.title.replace(/"/g, '""')}"`,
            `"${expense.category}"`,
            `"${expense.date}"`,
            `"${expense.amount}"`
        ];

        csv += row.join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "cashera-expenses.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString("en-IN", { month: "short" });
    const year = date.getFullYear();

    return `${day} ${month} ${year}`;
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}