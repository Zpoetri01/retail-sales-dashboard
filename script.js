
// RETAIL SALES PERFORMANCE DASHBOARD

const currencyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0
});

const numberFormatter = new Intl.NumberFormat("en-US");

let barChartInstance;
let lineChartInstance;
let pieChartInstance;

const chartColors = {
    blue: "#2563EB",
    purple: "#8B5CF6",
    cyan: "#06B6D4",
    green: "#10B981",
    slate: "#64748B",
    grid: "#E2E8F0",
    white: "#FFFFFF"
};

const categoryColors = [
    chartColors.blue,
    chartColors.purple,
    chartColors.cyan
];

// 1. MEMBACA DATASET CSV

Papa.parse("SampleSuperstore.csv", {
    download: true,
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,

    complete: function (results) {
        const data = results.data;

        if (!data.length) {
            showError("Dataset kosong atau tidak berhasil dibaca.");
            return;
        }

        console.log("Dataset berhasil dibaca:", data);
        processDashboard(data);
    },

    error: function (error) {
        showError("Gagal membaca CSV: " + error.message);
    }
});

// 2. MEMPROSES DATA

function processDashboard(data) {

    const validData = data.filter(row =>
        row["Order ID"] &&
        row["Order Date"] &&
        row["Category"] &&
        row["Segment"] &&
        Number.isFinite(Number(row["Sales"]))
    );

    if (!validData.length) {
        showError("Kolom dataset tidak sesuai atau tidak ditemukan.");
        return;
    }

    // Menghitung KPI

    const totalSales = validData.reduce(
        (sum, row) => sum + Number(row.Sales), 0
    );

    const totalProfit = validData.reduce(
        (sum, row) => sum + (Number(row.Profit) || 0), 0
    );

    const totalQuantity = validData.reduce(
        (sum, row) => sum + (Number(row.Quantity) || 0), 0
    );

    const uniqueOrders = new Set(
        validData.map(row => row["Order ID"])
    ).size;

    // Menampilkan KPI

    document.getElementById("totalSales").textContent =
        currencyFormatter.format(totalSales);

    document.getElementById("totalProfit").textContent =
        currencyFormatter.format(totalProfit);

    document.getElementById("totalOrders").textContent =
        numberFormatter.format(uniqueOrders);

    document.getElementById("totalQuantity").textContent =
        numberFormatter.format(totalQuantity);

    // Membuat agregasi data

    const categorySales = {};
    const segmentSales = {};
    const monthlySales = {};

    validData.forEach(row => {

        const sales = Number(row.Sales);

        // Agregasi kategori produk

        categorySales[row.Category] =
            (categorySales[row.Category] || 0) + sales;

        // Agregasi segmen pelanggan

        segmentSales[row.Segment] =
            (segmentSales[row.Segment] || 0) + sales;

        // Agregasi penjualan berdasarkan bulan

        const date = parseOrderDate(row["Order Date"]);

        if (date) {
            const monthKey =
                date.getFullYear() + "-" +
                String(date.getMonth() + 1).padStart(2, "0");

            monthlySales[monthKey] =
                (monthlySales[monthKey] || 0) + sales;
        }
    });

    // Menyiapkan label dan nilai chart

    const categories = Object.keys(categorySales);
    const categoryValues = Object.values(categorySales);

    const segments = Object.keys(segmentSales);
    const segmentValues = Object.values(segmentSales);

    const sortedMonths = Object.keys(monthlySales).sort();

    const monthLabels = sortedMonths.map(month => {
        const [year, monthNumber] = month.split("-").map(Number);

        return new Date(year, monthNumber - 1, 1)
            .toLocaleDateString("en-US", {
                month: "short",
                year: "numeric"
            });
    });

    const monthValues = sortedMonths.map(
        month => monthlySales[month]
    );

    // Membuat visualisasi

    createBarChart(categories, categoryValues);
    createLineChart(monthLabels, monthValues);
    createPieChart(segments, segmentValues);

    document.getElementById("loadingMessage").textContent =
        `Dashboard loaded successfully. ${validData.length.toLocaleString()} records processed.`;
}

// 3. MEMBACA FORMAT TANGGAL

function parseOrderDate(value) {

    if (value instanceof Date && !isNaN(value)) {
        return value;
    }

    const parts = String(value).trim().split("/");

    if (parts.length === 3) {
        const month = Number(parts[0]);
        const day = Number(parts[1]);

        let year = Number(parts[2]);

        if (year < 100) {
            year += year < 50 ? 2000 : 1900;
        }

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day
        ) {
            return date;
        }
    }

    const fallback = new Date(value);

    return isNaN(fallback) ? null : fallback;
}

// 4. BAR CHART
// SALES BY PRODUCT CATEGORY

function createBarChart(labels, values) {

    const ctx = document.getElementById("barChart");

    barChartInstance = new Chart(ctx, {
        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Total Sales",
                data: values,

                backgroundColor: categoryColors,

                borderRadius: 8,
                borderSkipped: false,
                maxBarThickness: 90
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#0F172A",
                    padding: 12,

                    callbacks: {
                        label: context =>
                            "Sales: " +
                            currencyFormatter.format(context.raw)
                    }
                }
            },

            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Product Category",
                        color: chartColors.slate
                    },

                    grid: {
                        display: false
                    },

                    ticks: {
                        color: chartColors.slate
                    }
                },

                y: {
                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Sales (USD)",
                        color: chartColors.slate
                    },

                    ticks: {
                        color: chartColors.slate,

                        callback: value =>
                            "$" + Number(value).toLocaleString()
                    },

                    grid: {
                        color: chartColors.grid
                    }
                }
            }
        }
    });
}

// 5. LINE CHART
// MONTHLY SALES TREND

function createLineChart(labels, values) {

    const ctx = document.getElementById("lineChart");

    lineChartInstance = new Chart(ctx, {
        type: "line",

        data: {
            labels: labels,

            datasets: [{
                label: "Monthly Sales",
                data: values,

                borderColor: chartColors.blue,
                backgroundColor: "rgba(37, 99, 235, 0.08)",

                borderWidth: 2.5,
                fill: true,
                tension: 0.35,

                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: chartColors.cyan,
                pointBorderColor: chartColors.white,
                pointBorderWidth: 2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                intersect: false,
                mode: "index"
            },

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    backgroundColor: "#0F172A",
                    padding: 12,

                    callbacks: {
                        label: context =>
                            "Sales: " +
                            currencyFormatter.format(context.raw)
                    }
                }
            },

            scales: {
                x: {
                    title: {
                        display: true,
                        text: "Month",
                        color: chartColors.slate
                    },

                    ticks: {
                        color: chartColors.slate,
                        maxTicksLimit: 12
                    },

                    grid: {
                        color: chartColors.grid
                    }
                },

                y: {
                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Sales (USD)",
                        color: chartColors.slate
                    },

                    ticks: {
                        color: chartColors.slate,

                        callback: value =>
                            "$" + Number(value).toLocaleString()
                    },

                    grid: {
                        color: chartColors.grid
                    }
                }
            }
        }
    });
}

// 6. PIE CHART
// SALES BY CUSTOMER SEGMENT

function createPieChart(labels, values) {

    const ctx = document.getElementById("pieChart");

    pieChartInstance = new Chart(ctx, {
        type: "pie",

        data: {
            labels: labels,

            datasets: [{
                label: "Sales Distribution",
                data: values,

                backgroundColor: categoryColors,

                borderColor: chartColors.white,
                borderWidth: 3,
                hoverOffset: 10
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: chartColors.slate,
                        padding: 20,
                        usePointStyle: true,
                        pointStyle: "circle"
                    }
                },

                tooltip: {
                    backgroundColor: "#0F172A",
                    padding: 12,

                    callbacks: {
                        label: context => {

                            const total = context.dataset.data.reduce(
                                (sum, value) => sum + value, 0
                            );

                            const percentage =
                                (context.raw / total * 100).toFixed(1);

                            return `${context.label}: ${
                                currencyFormatter.format(context.raw)
                            } (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// 7. ERROR HANDLING

function showError(message) {

    const loadingMessage =
        document.getElementById("loadingMessage");

    loadingMessage.textContent = message;
    loadingMessage.style.color = "#DC2626";

    console.error(message);
}
