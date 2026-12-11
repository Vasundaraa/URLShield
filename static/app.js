
// =====================================
// 1. GET HTML ELEMENTS
// =====================================

const urlInput = document.getElementById("urlInput");
const scanBtn = document.getElementById("scanBtn");
const errorMessage = document.getElementById("errorMessage");

const resultsSection = document.getElementById("results");
const clearUrlBtn = document.getElementById("clearUrlBtn");

urlInput.addEventListener("input", function() {
    clearUrlBtn.classList.toggle("visible", urlInput.value.length > 0);
});

clearUrlBtn.addEventListener("click", function() {
    urlInput.value = "";
    clearUrlBtn.classList.remove("visible");
    urlInput.focus();
});

// =====================================
// 2. SCAN URL
// =====================================

async function scanURL() {

    const url = urlInput.value.trim();

    // Check whether input is empty
    if (!url) {
        errorMessage.textContent = "Please enter a URL first.";
        return;
    }

    errorMessage.textContent = "";

const scanLoader = document.getElementById("scanLoader");

scanLoader.classList.remove("hidden");

scanBtn.disabled = true;
scanBtn.textContent = "Scanning...";

    try {

        // Send URL to Flask backend
        const [response] = await Promise.all([
    fetch("/api/scan", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ url: url })
    }),

    new Promise(resolve => setTimeout(resolve, 800))
]);

        const data = await response.json();

        // Check for backend errors
        if (!response.ok) {
            throw new Error(data.error || "Unable to analyze URL.");
        }

        // Display the analysis
        displayResults(data);

    } catch (error) {

        errorMessage.textContent = error.message;

    } finally {

    scanLoader.classList.add("hidden");

    scanBtn.disabled = false;
    scanBtn.textContent = "Scan URL →";

}

}


// =====================================
// 3. DISPLAY RESULTS
// =====================================

function displayResults(data) {

    resultsSection.classList.remove("hidden");
    loadHistory();

    // Display basic information
    document.getElementById("score").textContent = data.score;

    document.getElementById("verdict").textContent = data.verdict;

    document.getElementById("resultURL").textContent = data.url;

    document.getElementById("resultDomain").textContent = data.domain;

    document.getElementById("warningCount").textContent =
        data.indicator_count;

    // Verdict description and color
    verdict.textContent = data.verdict;

verdict.classList.remove(
    "verdict-low",
    "verdict-suspicious",
    "verdict-high",
    "verdict-none"
);

if (data.score >= 60) {
    verdict.classList.add("verdict-high");
} else if (data.score >= 30) {
    verdict.classList.add("verdict-suspicious");
} else if (data.score == 0) {
    verdict.classList.add("verdict-none");
}
else{
    verdict.classList.add("verdict-low");
}
    const description = document.getElementById("verdictDescription");

    if (data.score >= 60) {

        verdict.style.color = "#ff626f";
        description.textContent = "High possibility of suspicious URL characteristics.";

    } else if (data.score >= 30) {

        verdict.style.color = "#ffbd59";
        description.textContent = "Some suspicious characteristics were detected.";

    } else {

        verdict.style.color = "#48df9b";
        description.textContent = "Few suspicious characteristics were detected.";

    }

    // Update circular score gauge
    const scoreCircle = document.getElementById("scoreCircle");

    const degrees = (data.score / 100) * 360;

    scoreCircle.style.background = `
        conic-gradient(
            #9b70ff 0deg,
            #548cff ${degrees}deg,
            #292d4b ${degrees}deg,
            #292d4b 360deg
        )
    `;

    // Display detection indicators
    const indicatorsList = document.getElementById("indicatorsList");

    indicatorsList.replaceChildren();

    if (data.indicators && data.indicators.length > 0) {

        
data.indicators.forEach(function(indicator) {

    const item = document.createElement("div");

    let message;

    if (typeof indicator === "string") {

        message = indicator;

    } else if (typeof indicator === "object" && indicator !== null) {

        message = Object.entries(indicator)
            .map(([key, value]) => `${key}: ${value}`)
            .join(" | ");

    } else {

        message = String(indicator);

    }

    item.textContent = "⚠ " + message;

    indicatorsList.appendChild(item);

});


    } else {

        const item = document.createElement("p");

        item.textContent = "No suspicious indicators detected.";

        indicatorsList.appendChild(item);

    }

    // Scroll to results
    resultsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// =====================================
// 4. BUTTON CLICK EVENT
// =====================================

scanBtn.addEventListener("click", scanURL);


// Press Enter to scan
urlInput.addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        scanURL();
    }

});

// =====================================
// 5. LOAD SCAN HISTORY
// =====================================

async function loadHistory() {

    const historyBody = document.getElementById("historyBody");

    try {

        const response = await fetch("/api/history");

        if (!response.ok) {
            throw new Error("Unable to load scan history.");
        }

        const history = await response.json();

        // Clear the existing table content
        historyBody.replaceChildren();

// Calculate dashboard statistics
document.getElementById("totalScans").textContent = history.length;

document.getElementById("highRiskCount").textContent =
    history.filter(scan => scan.score >= 60).length;

document.getElementById("suspiciousCount").textContent =
    history.filter(scan => scan.score >= 30 && scan.score < 60).length;


        // Check whether history is empty
        if (history.length === 0) {

            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 4;
            cell.textContent = "No scan history available.";

            row.appendChild(cell);
            historyBody.appendChild(row);

            return;
        }

        // Display every scan
        history.forEach(function(scan) {

            const row = document.createElement("tr");

            const urlCell = document.createElement("td");
            const scoreCell = document.createElement("td");
            const verdictCell = document.createElement("td");
            const dateCell = document.createElement("td");

            urlCell.textContent = scan.url;
            scoreCell.textContent = scan.score + " / 100";
            verdictCell.textContent = scan.verdict;
            dateCell.textContent = scan.scanned_at;

            // Style verdict based on risk
            if (scan.score >= 60) {
                verdictCell.style.color = "#ff626f";
            } else if (scan.score >= 30) {
                verdictCell.style.color = "#ffbd59";
            } else if (scan.score == 0) {
                verdictCell.style.color = "#48df9b";
            }
            else{
                verdictCell.style.color = "#9b70ff";
            }

            row.appendChild(urlCell);
            row.appendChild(scoreCell);
            row.appendChild(verdictCell);
            row.appendChild(dateCell);

            historyBody.appendChild(row);

        });

    } catch (error) {

        historyBody.replaceChildren();

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = error.message;

        row.appendChild(cell);
        historyBody.appendChild(row);

    }

}


// =====================================
// 6. LOAD HISTORY WHEN PAGE OPENS
// =====================================

loadHistory();

// =====================================
// 7. CLEAR SCAN HISTORY
// =====================================

const clearHistoryBtn = document.getElementById("clearHistoryBtn");

async function clearHistory() {

    const confirmClear = confirm(
        "Are you sure you want to delete all scan history?"
    );

    if (!confirmClear) {
        return;
    }

    try {

        const response = await fetch("/api/history", {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to clear history.");
        }

        // Refresh the history table
        await loadHistory();

        alert("Scan history cleared successfully!");

    } catch (error) {

        alert(error.message);

    }

}


// Button click event
clearHistoryBtn.addEventListener("click", clearHistory);
