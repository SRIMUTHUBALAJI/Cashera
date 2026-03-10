const monthFilter = document.getElementById("monthFilter");
const categoryFilter = document.getElementById("categoryFilter");
const downloadReportBtn = document.getElementById("downloadReportBtn");

const totalSpendingEl = document.getElementById("totalSpending");
const currentMonthSpendingEl = document.getElementById("currentMonthSpending");
const topCategoryEl = document.getElementById("topCategory");
const totalTransactionsEl = document.getElementById("totalTransactions");

const reportTableBody = document.getElementById("reportTableBody");
const categorySummary = document.getElementById("categorySummary");
const monthlySummary = document.getElementById("monthlySummary");

let monthlyTrendChart = null;
let categoryBarChart = null;

const expenses = JSON.parse(localStorage.getItem("expenses")) || [];

populateMonthFilter();
refreshReports();

monthFilter.addEventListener("change", refreshReports);
categoryFilter.addEventListener("change", refreshReports);
downloadReportBtn.addEventListener("click", downloadCSVReport);

function populateMonthFilter() {
    const months = [...new Set(
        expenses.map(expense => getMonthYear(expense.date))
    )];

    months.sort((a, b) => new Date("1 " + b) - new Date("1 " + a));

    months.forEach(month => {
        const option = document.createElement("option");
        option.value = month;
        option.textContent = month;
        monthFilter.appendChild(option);
    });
}

function refreshReports() {
    const filteredExpenses = getFilteredExpenses();

    updateTopCards(filteredExpenses);
    renderTable(filteredExpenses);
    renderCategorySummary(filteredExpenses);
    renderMonthlySummary(filteredExpenses);
    renderMonthlyTrendChart(filteredExpenses);
    renderCategoryBarChart(filteredExpenses);
}

function getFilteredExpenses() {
    const selectedMonth = monthFilter.value;
    const selectedCategory = categoryFilter.value;

    return expenses.filter(expense => {
        const expenseMonth = getMonthYear(expense.date);

        const matchMonth = selectedMonth === "All" || expenseMonth === selectedMonth;
        const matchCategory = selectedCategory === "All" || expense.category === selectedCategory;

        return matchMonth && matchCategory;
    });
}

function updateTopCards(filteredExpenses) {
    const totalSpending = filteredExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

    const now = new Date();
    const currentMonthName = now.toLocaleString("en-IN", { month: "long", year: "numeric" });

    const currentMonthTotal = expenses
        .filter(expense => getMonthYear(expense.date) === currentMonthName)
        .reduce((sum, expense) => sum + Number(expense.amount), 0);

    const categoryTotals = {};
    filteredExpenses.forEach(expense => {
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + Number(expense.amount);
    });

    let highestCategory = "-";
    let highestAmount = 0;

    for (let category in categoryTotals) {
        if (categoryTotals[category] > highestAmount) {
            highestAmount = categoryTotals[category];
            highestCategory = category;
        }
    }

    totalSpendingEl.textContent = `₹${totalSpending.toLocaleString("en-IN")}`;
    currentMonthSpendingEl.textContent = `₹${currentMonthTotal.toLocaleString("en-IN")}`;
    topCategoryEl.textContent = highestCategory;
    totalTransactionsEl.textContent = filteredExpenses.length;
}

function renderTable(filteredExpenses) {
    reportTableBody.innerHTML = "";

    if (filteredExpenses.length === 0) {
        reportTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="empty-text">No report data found.</td>
            </tr>
        `;
        return;
    }

    [...filteredExpenses].reverse().forEach(expense => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHtml(expense.title)}</td>
            <td>${escapeHtml(expense.category)}</td>
            <td>${formatDate(expense.date)}</td>
            <td>${getMonthYear(expense.date)}</td>
            <td class="amount">₹${Number(expense.amount).toLocaleString("en-IN")}</td>
        `;

        reportTableBody.appendChild(row);
    });
}

function renderCategorySummary(filteredExpenses) {
    categorySummary.innerHTML = "";

    if (filteredExpenses.length === 0) {
        categorySummary.innerHTML = `<p class="empty-text">No category summary available.</p>`;
        return;
    }

    const categoryTotals = {};

    filteredExpenses.forEach(expense => {
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + Number(expense.amount);
    });

    Object.keys(categoryTotals).forEach(category => {
        const total = categoryTotals[category];
        const count = filteredExpenses.filter(expense => expense.category === category).length;

        const box = document.createElement("div");
        box.classList.add("summary-box");

        box.innerHTML = `
            <h3>${escapeHtml(category)}</h3>
            <p>Total Spent</p>
            <strong>₹${total.toLocaleString("en-IN")}</strong>
            <p>Transactions: ${count}</p>
        `;

        categorySummary.appendChild(box);
    });
}

function renderMonthlySummary(filteredExpenses) {
    monthlySummary.innerHTML = "";

    if (filteredExpenses.length === 0) {
        monthlySummary.innerHTML = `<p class="empty-text">No monthly summary available.</p>`;
        return;
    }

    const monthTotals = {};

    filteredExpenses.forEach(expense => {
        const month = getMonthYear(expense.date);
        monthTotals[month] = (monthTotals[month] || 0) + Number(expense.amount);
    });

    const sortedMonths = Object.keys(monthTotals).sort((a, b) => new Date("1 " + b) - new Date("1 " + a));

    sortedMonths.forEach(month => {
        const box = document.createElement("div");
        box.classList.add("month-box");

        box.innerHTML = `
            <h3>${month}</h3>
            <p>Total Spending</p>
            <strong>₹${monthTotals[month].toLocaleString("en-IN")}</strong>
        `;

        monthlySummary.appendChild(box);
    });
}

function renderMonthlyTrendChart(filteredExpenses) {
    const ctx = document.getElementById("monthlyTrendChart");

    const monthTotals = {};

    filteredExpenses.forEach(expense => {
        const month = getMonthYear(expense.date);
        monthTotals[month] = (monthTotals[month] || 0) + Number(expense.amount);
    });

    const labels = Object.keys(monthTotals).sort((a, b) => new Date("1 " + a) - new Date("1 " + b));
    const data = labels.map(label => monthTotals[label]);

    if (monthlyTrendChart) {
        monthlyTrendChart.destroy();
    }

    monthlyTrendChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "Monthly Spending",
                data: data,
                borderColor: "#2f855a",
                backgroundColor: "rgba(47,133,90,0.15)",
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function renderCategoryBarChart(filteredExpenses) {
    const ctx = document.getElementById("categoryBarChart");

    const categoryTotals = {};

    filteredExpenses.forEach(expense => {
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + Number(expense.amount);
    });

    const labels = Object.keys(categoryTotals);
    const data = Object.values(categoryTotals);

    if (categoryBarChart) {
        categoryBarChart.destroy();
    }

    categoryBarChart = new Chart(ctx, {
        type: "bar",
        data: {
            labels: labels,
            datasets: [{
                label: "Category Spending",
                data: data,
                backgroundColor: [
                    "#2f855a",
                    "#48bb78",
                    "#68d391",
                    "#9ae6b4",
                    "#38a169",
                    "#276749"
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function downloadCSVReport() {
    const filteredExpenses = getFilteredExpenses();

    if (filteredExpenses.length === 0) {
        alert("No report data to download");
        return;
    }

    let csv = "Title,Category,Date,Month,Amount\n";

    filteredExpenses.forEach(expense => {
        const row = [
            `"${expense.title.replace(/"/g, '""')}"`,
            `"${expense.category}"`,
            `"${expense.date}"`,
            `"${getMonthYear(expense.date)}"`,
            `"${expense.amount}"`
        ];
        csv += row.join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "cashera-reports.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

function getMonthYear(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString("en-IN", { month: "long", year: "numeric" });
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