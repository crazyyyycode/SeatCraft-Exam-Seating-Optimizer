
let students = [];
let seats = [];
let assignments = {};
let rows = 5;
let benches = 4;
let seatsPerBench = 2;

// Sample student data
const sampleStudents = [
    {roll:101, name:"Student 1", subject:"Python", accessibility:false},
    {roll:102, name:"Student 2", subject:"Python", accessibility:false},
    {roll:103, name:"Student 3", subject:"Java", accessibility:false},
    {roll:104, name:"Student 4", subject:"Java", accessibility:true},
    {roll:105, name:"Student 5", subject:"SQL", accessibility:false},
    {roll:106, name:"Student 6", subject:"SQL", accessibility:false},
    {roll:107, name:"Student 7", subject:"Python", accessibility:false},
    {roll:108, name:"Student 8", subject:"Java", accessibility:false},
    {roll:109, name:"Student 9", subject:"SQL", accessibility:false},
    {roll:110, name:"Student 10", subject:"Python", accessibility:false},
    {roll:111, name:"Student 11", subject:"Java", accessibility:false},
    {roll:112, name:"Student 12", subject:"SQL", accessibility:false}
];

// Load sample students
function loadSample() {
    students = sampleStudents.map(s => ({...s}));
    assignments = {};

    displayStudents();
    updateDashboard();

    document.getElementById("uploadMessage").textContent =
        "Sample student data loaded successfully.";

    createClassroom();
}

// Display students
function displayStudents() {
    const table = document.getElementById("studentTable");
    table.innerHTML = "";

    students.forEach(student => {
        table.innerHTML += `
            <tr>
                <td>${student.roll}</td>
                <td>${student.name}</td>
                <td>${student.subject}</td>
                <td>${student.accessibility ? "Yes" : "No"}</td>
            </tr>
        `;
    });

    updateSwapOptions();
}

// Upload CSV file
function uploadCSV() {
    const file = document.getElementById("csvFile").files[0];

    if (!file) {
        alert("Please select a CSV file.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
        try {
            const lines = event.target.result.trim().split(/\r?\n/);
            const headers = lines[0].replace(/^\uFEFF/, "")
                .split(",").map(x => x.trim().toLowerCase());

            const required = ["roll_no", "name", "subject", "accessibility"];

            if (!required.every(h => headers.includes(h))) {
                throw new Error(
                    "CSV must contain roll_no, name, subject and accessibility."
                );
            }

            const newStudents = lines.slice(1)
                .filter(line => line.trim())
                .map(line => {
                    const values = line.split(",");
                    const data = {};

                    headers.forEach((header, index) => {
                        data[header] = (values[index] || "").trim();
                    });

                    if (!data.roll_no || !data.name || !data.subject) {
                        throw new Error("A student record has missing information.");
                    }

                    return {
                        roll: data.roll_no,
                        name: data.name,
                        subject: data.subject,
                        accessibility: /^(yes|true|1)$/i.test(data.accessibility)
                    };
                });

            const rollNumbers = newStudents.map(s => s.roll);

            if (new Set(rollNumbers).size !== rollNumbers.length) {
                throw new Error("Duplicate roll numbers found.");
            }

            students = newStudents;
            assignments = {};

            displayStudents();
            updateDashboard();

            document.getElementById("uploadMessage").textContent =
                students.length + " students uploaded successfully.";

        } catch (error) {
            alert(error.message);
        }
    };

    reader.readAsText(file);
}

// Create classroom
function createClassroom() {
    rows = Number(document.getElementById("rows").value);
    benches = Number(document.getElementById("benches").value);
    seatsPerBench = Number(document.getElementById("seats").value);

    if (!Number.isInteger(rows) || !Number.isInteger(benches) ||
        !Number.isInteger(seatsPerBench) ||
        rows < 1 || benches < 1 || seatsPerBench < 1 ||
        rows > 12 || benches > 12 || seatsPerBench > 4) {
        alert("Enter valid classroom dimensions.");
        return;
    }

    seats = [];

    for (let r = 0; r < rows; r++) {
        for (let b = 0; b < benches; b++) {
            for (let s = 0; s < seatsPerBench; s++) {
                seats.push({
                    id: `R${r+1}-B${b+1}-S${s+1}`,
                    row: r,
                    bench: b,
                    position: s,
                    status: "available"
                });
            }
        }
    }

    assignments = {};
    displayClassroom();
    updateDashboard();
    updateSwapOptions();
}

// Display classroom grid
function displayClassroom() {
    const classroom = document.getElementById("classroom");
    classroom.innerHTML = "";

    for (let r = 0; r < rows; r++) {
        for (let b = 0; b < benches; b++) {
            const bench = document.createElement("div");
            bench.className = "bench";

            for (let s = 0; s < seatsPerBench; s++) {
                const id = `R${r+1}-B${b+1}-S${s+1}`;
                const seat = seats.find(x => x.id === id);

                const button = document.createElement("button");
                button.className = "seat " + seat.status;

                const student = assignments[id];

                button.textContent = student
                    ? `${student.roll} ${student.name}`
                    : id;

                button.title = student
                    ? `${student.name} - ${student.subject}`
                    : id;

                button.onclick = function() {
                    changeSeatStatus(id);
                };

                bench.appendChild(button);
            }

            classroom.appendChild(bench);
        }
    }
}

// Change seat status
function changeSeatStatus(id) {
    if (assignments[id]) {
        alert("Clear seating before changing an occupied seat.");
        return;
    }

    const seat = seats.find(s => s.id === id);

    const status = ["available", "broken", "accessible"];
    const next = (status.indexOf(seat.status) + 1) % status.length;

    seat.status = status[next];

    displayClassroom();
    updateDashboard();
}

// Generate automatic seating
function generateSeating() {
    if (students.length === 0) {
        alert("Please upload student data first.");
        return;
    }

    const usable = seats.filter(s => s.status !== "broken");
    const accessibleSeats = usable.filter(s => s.status === "accessible");
    const normalSeats = usable.filter(s => s.status === "available");

    const needs = students.filter(s => s.accessibility);
    const others = students.filter(s => !s.accessibility);

    if (needs.length > accessibleSeats.length) {
        alert("Not enough accessible seats. Mark more accessible seats.");
        return;
    }

    if (students.length > usable.length) {
        alert("Not enough available classroom seats.");
        return;
    }

    const reserved = {};

    needs.forEach((student, index) => {
        reserved[accessibleSeats[index].id] = student;
    });

    const remainingSeats = [
        ...accessibleSeats.slice(needs.length),
        ...normalSeats
    ];

    let bestPlan = null;
    let bestScore = Infinity;

    // Try different initial arrangements
    for (let attempt = 0; attempt < 120; attempt++) {
        const shuffled = [...others].sort(() => Math.random() - 0.5);
        const plan = {...reserved};

        shuffled.forEach((student, index) => {
            plan[remainingSeats[index].id] = student;
        });

        const score = getPenalty(plan);

        if (score < bestScore) {
            bestScore = score;
            bestPlan = plan;
        }

        if (score === 0) break;
    }

    assignments = bestPlan || reserved;

    // Try improving the seating using swaps
    let improved = true;
    let passes = 0;

    while (improved && passes < 5) {
        improved = false;
        passes++;

        const ids = Object.keys(assignments);

        for (let i = 0; i < ids.length && !improved; i++) {
            for (let j = i + 1; j < ids.length; j++) {
                const a = assignments[ids[i]];
                const b = assignments[ids[j]];

                // Protect students requiring accessible seats
                if (a.accessibility || b.accessibility) continue;

                assignments[ids[i]] = b;
                assignments[ids[j]] = a;

                const score = getPenalty(assignments);

                if (score < bestScore) {
                    bestScore = score;
                    improved = true;
                    break;
                }

                assignments[ids[i]] = a;
                assignments[ids[j]] = b;
            }
        }
    }

    displayClassroom();
    calculatePenalty();
    updateDashboard();
    updateSwapOptions();

    document.getElementById("result").textContent =
        `${Object.keys(assignments).length} students assigned successfully.`;
}

// Check whether two seats are adjacent
function areAdjacent(a, b) {
    const sideBySide =
        a.row === b.row &&
        a.bench === b.bench &&
        Math.abs(a.position - b.position) === 1;

    const frontBack =
        a.bench === b.bench &&
        a.position === b.position &&
        Math.abs(a.row - b.row) === 1;

    return sideBySide || frontBack;
}

// Calculate penalty for a seating plan
function getPenalty(plan) {
    let sameSubject = 0;
    let consecutiveRoll = 0;

    const ids = Object.keys(plan);

    for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
            const seatA = seats.find(s => s.id === ids[i]);
            const seatB = seats.find(s => s.id === ids[j]);

            const a = plan[ids[i]];
            const b = plan[ids[j]];

            if (!areAdjacent(seatA, seatB)) continue;

            if (a.subject.toLowerCase() === b.subject.toLowerCase()) {
                sameSubject++;
            }

            if (Math.abs(Number(a.roll) - Number(b.roll)) === 1) {
                consecutiveRoll++;
            }
        }
    }

    return sameSubject * 10 + consecutiveRoll * 5;
}

// Display penalty breakdown
function calculatePenalty() {
    let sameSubject = 0;
    let consecutiveRoll = 0;

    const ids = Object.keys(assignments);

    for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
            const seatA = seats.find(s => s.id === ids[i]);
            const seatB = seats.find(s => s.id === ids[j]);

            if (!areAdjacent(seatA, seatB)) continue;

            const a = assignments[ids[i]];
            const b = assignments[ids[j]];

            if (a.subject.toLowerCase() === b.subject.toLowerCase()) {
                sameSubject++;
            }

            if (Math.abs(Number(a.roll) - Number(b.roll)) === 1) {
                consecutiveRoll++;
            }
        }
    }

    const samePenalty = sameSubject * 10;
    const rollPenalty = consecutiveRoll * 5;
    const total = samePenalty + rollPenalty;

    document.getElementById("penaltyTable").innerHTML = `
        <tr>
            <td>Same subject adjacency</td>
            <td>${sameSubject}</td>
            <td>${samePenalty}</td>
        </tr>
        <tr>
            <td>Consecutive roll numbers</td>
            <td>${consecutiveRoll}</td>
            <td>${rollPenalty}</td>
        </tr>
    `;

    document.getElementById("penaltyCount").textContent = total;

    return total;
}

// Update dashboard
function updateDashboard() {
    document.getElementById("studentCount").textContent =
        students.length;

    document.getElementById("seatCount").textContent =
        seats.filter(s => s.status !== "broken").length;

    document.getElementById("assignedCount").textContent =
        Object.keys(assignments).length;
}

// Update student dropdowns
function updateSwapOptions() {
    const a = document.getElementById("studentA");
    const b = document.getElementById("studentB");

    a.innerHTML = '<option value="">Select student</option>';
    b.innerHTML = '<option value="">Select student</option>';

    Object.entries(assignments).forEach(([id, student]) => {
        const option1 = new Option(
            `${student.roll} - ${student.name}`, id
        );
        const option2 = new Option(
            `${student.roll} - ${student.name}`, id
        );

        a.add(option1);
        b.add(option2);
    });
}

// Swap two students
function swapStudents() {
    const idA = document.getElementById("studentA").value;
    const idB = document.getElementById("studentB").value;

    if (!idA || !idB || idA === idB) {
        alert("Select two different students.");
        return;
    }

    const studentA = assignments[idA];
    const studentB = assignments[idB];

    if (studentA.accessibility || studentB.accessibility) {
        alert("Students requiring accessible seating cannot be swapped in this prototype.");
        return;
    }

    const before = calculatePenalty();

    assignments[idA] = studentB;
    assignments[idB] = studentA;

    displayClassroom();

    const after = calculatePenalty();
    updateDashboard();
    updateSwapOptions();

    document.getElementById("swapMessage").textContent =
        `Penalty before: ${before}. Penalty after: ${after}.`;
}

// Clear seating
function clearSeating() {
    assignments = {};

    displayClassroom();
    updateDashboard();
    updateSwapOptions();

    document.getElementById("penaltyTable").innerHTML = "";
    document.getElementById("penaltyCount").textContent = "0";
    document.getElementById("result").textContent =
        "Seating arrangement cleared.";
}

// Start application
createClassroom();
