const BASE_URL =
  location.hostname === "localhost"
    ? "http://localhost:5000"
    : "https://xiomara-chemoreceptive-simon.ngrok-free.dev";

async function loadAnalytics() {
  const token = localStorage.getItem("token");

  if (!token) {
    alert("Login required. Please login first!");
    return;
  }

  try {
    // -------- TOTAL STATS --------
    const resTotal = await fetch(`${BASE_URL}/api/admin/analytics`, {
      headers: { Authorization: "Bearer " + token }
    });
    const totalData = await resTotal.json();

    console.log("Total Analytics:", totalData);

    document.getElementById("students").innerText = totalData.totalStudents || 0;
    document.getElementById("teachers").innerText = totalData.totalTeachers || 0;
    document.getElementById("classes").innerText = totalData.totalClasses || 0;

    // -------- ATTENDANCE DATA --------
    const resAttendance = await fetch(`${BASE_URL}/api/admin/attendance`, {
      headers: { Authorization: "Bearer " + token }
    });
    const attendanceData = await resAttendance.json();

    console.log("Attendance Data:", attendanceData);

    createSubjectStats(attendanceData);

  } catch (err) {
    console.error("Error fetching analytics:", err);
    alert("Error loading analytics. Check console.");
  }
}

function createSubjectStats(attendanceData) {
  const subjectCount = {};

  attendanceData.forEach(a => {
    const subject = a.subject?.name || "Unknown";
    subjectCount[subject] = (subjectCount[subject] || 0) + 1;
  });

  console.log("Subject Count:", subjectCount);

  // -------- DISPLAY COUNT --------
  const list = document.getElementById("subjectCounts");
  list.innerHTML = "";
  Object.keys(subjectCount).forEach(sub => {
    const li = document.createElement("li");
    li.innerText = `${sub}: ${subjectCount[sub]}`;
    list.appendChild(li);
  });

  // -------- CREATE CHART --------
  createSubjectChart(subjectCount);
}

function createSubjectChart(subjectCount) {
  const labels = Object.keys(subjectCount);
  const values = Object.values(subjectCount);

  const ctx = document.getElementById("subjectChart");

  new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [{
        label: "Attendance Count",
        data: values,
        backgroundColor: "rgba(54, 162, 235, 0.6)",
        borderColor: "rgba(54, 162, 235, 1)",
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: { beginAtZero: true, precision: 0 }
      }
    }
  });
}

// Load analytics when page opens
loadAnalytics();