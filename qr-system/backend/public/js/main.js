/* =====================================================
   API CONFIG
===================================================== */

const BASE_URL =
    location.hostname === "localhost"
        ? "http://localhost:5000"
        : "https://xiomara-chemoreceptive-simon.ngrok-free.dev";

const API_AUTH = `${BASE_URL}/api/auth`;
const API_QR   = `${BASE_URL}/api/qr`;

let attendanceData = [];


/* =====================================================
   REGISTER
===================================================== */
async function registerUser() {
    const username = document.getElementById("username")?.value;
    const email = document.getElementById("email")?.value;
    const password = document.getElementById("password")?.value;
    const mobile = document.getElementById("mobile")?.value;
    const role = document.getElementById("role")?.value;
    const enrollment = document.getElementById("enrollment")?.value;
    const semester = document.getElementById("semester")?.value;
    const course = document.getElementById("course")?.value

    if (!username || !email || !password || !mobile || !role) {
    alert("All fields are required");
    return;
}

// Extra validation for students
if (role === "student" && (!enrollment || !semester)) {
    alert("Enrollment and Semester required for students");
    return;
}


    const res = await fetch(`${API_AUTH}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password, mobile, role, enrollment,
    semester,course })
    });

    const data = await res.json();
    if (!res.ok) return alert(data.msg);

    alert("Registration successful");
    window.location.href = "index.html";
}


/* =====================================================
   LOGIN
===================================================== */
async function login() {
    const email = document.getElementById("email")?.value;
    const password = document.getElementById("password")?.value;

    const res = await fetch(`${API_AUTH}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (!res.ok) return alert(data.msg);

    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);

    window.location.href =
        data.role === "teacher"
            ? "teacher-dashboard.html"
            : "student-dashboard.html";
}

function logout() {
    localStorage.clear();
    window.location.href = "index.html";
}

/* =====================================================
   STUDENT DASHBOARD (QR SCANNER)
===================================================== */
document.addEventListener("DOMContentLoaded", () => {

    if (!window.location.pathname.includes("student-scan.html")) return;

    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token || role !== "student") {
        alert("Login as student");
        window.location.href = "login.html";
        return;
    }

    const scanResult = document.getElementById("scanResult");
    const html5QrCode = new Html5Qrcode("reader");
    const cameraSelect = document.getElementById("cameraSelect");
    const scanBtn = document.getElementById("scanBtn");
    const reader = document.getElementById("reader");

    let currentCameraId = null;
    let scannerRunning = false;

    // Load cameras but DO NOT start
    Html5Qrcode.getCameras().then(cameras => {

        if (!cameras || cameras.length === 0) {
            alert("No camera found");
            return;
        }

        cameras.forEach((cam, index) => {
            const option = document.createElement("option");
            option.value = cam.id;
            option.text = cam.label || `Camera ${index + 1}`;
            cameraSelect.appendChild(option);
        });

        currentCameraId = cameras[0].id;
        cameraSelect.value = currentCameraId;

    }).catch(err => {
        console.error("Camera loading error:", err);
    });

    // Start scanning only when button clicked
    scanBtn?.addEventListener("click", () => {

        if (!currentCameraId) {
            alert("Camera not ready");
            return;
        }

        reader.style.display = "block";
        cameraSelect.style.display = "inline-block";
        scanBtn.style.display = "none";

        startScanner(currentCameraId);
    });

    cameraSelect?.addEventListener("change", () => {
        currentCameraId = cameraSelect.value;

        if (scannerRunning) {
            html5QrCode.stop().then(() => {
                startScanner(currentCameraId);
            });
        }
    });
    function showMessage(message, type = "success") {
    const box = document.getElementById("msgBox");
    if (!box) return alert(message);

    box.innerText = message;
    box.className = "msg show " + type;

    setTimeout(() => {
        box.classList.remove("show");
    }, 3000);
}


    function startScanner(cameraId) {

        scannerRunning = true;

        html5QrCode.start(
            cameraId,
            { fps: 10, qrbox: 250 },
            async qrToken => {

                await html5QrCode.stop();
                scannerRunning = false;

                const res = await fetch(`${API_QR}/scan`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ qrToken })
                });

                const data = await res.json();
                showMessage(data.msg, res.ok ? "success" : "error");


                // Show button again
                scanBtn.style.display = "inline-block";
            }
        ).catch(err => {
            console.error("Camera start error:", err);
            scannerRunning = false;
        });
    }



});




/* =====================================================
   TEACHER PAGES (QR + ATTENDANCE)
===================================================== */
document.addEventListener("DOMContentLoaded", () => {

    // Run only on teacher pages
    if (
        !window.location.pathname.includes("teacher-qr.html") &&
        !window.location.pathname.includes("teacher-dashboard.html") &&
        !window.location.pathname.includes("teacher-attendance.html")
    ) return;

    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!token || role !== "teacher") {
        alert("Login as teacher");
        window.location.href = "login.html";
        return;
    }

    /* =====================================================
       QR GENERATION PAGE
    ===================================================== */
   if (window.location.pathname.includes("teacher-qr.html")) {

        const subjectSelect = document.getElementById("subject");
        const qrImg = document.getElementById("qrImg");
        const expiryText = document.getElementById("expiry");

        async function loadSubjects() {
            const res = await fetch(`${API_QR}/teacher/subjects`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const data = await res.json();

            subjectSelect.innerHTML = `<option value="">Select Subject</option>`;

            data.forEach(s => {
                subjectSelect.innerHTML +=
                    `<option value="${s._id}">${s.name}</option>`;
            });
        }

        loadSubjects();

        document.getElementById("generateQrBtn").onclick = async () => {

            if (!subjectSelect.value) {
                alert("Select subject");
                return;
            }

            const res = await fetch(`${API_QR}/generate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    subject: subjectSelect.value
                })
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.msg || "QR generation failed");
                return;
            }

            qrImg.src = data.qrImage;
            expiryText.innerText =
                "Expires at: " + new Date(data.expiresAt).toLocaleTimeString();
        };
    }

    /* =====================================================
       ATTENDANCE PAGE
    ===================================================== */
    if (window.location.pathname.includes("teacher-attendance.html")) {

        const attendanceContainer =
            document.getElementById("attendanceContainer");

        async function loadAttendance() {

    const res = await fetch(`${API_QR}/attendance`, {
        headers: { Authorization: `Bearer ${token}` }
    });

    const result = await res.json();
    const data = result.attendance || result;

    attendanceContainer.innerHTML = "";

    if (!data || data.length === 0) {
        attendanceContainer.innerHTML = "<p>No attendance found</p>";
        return;
    }

    const grouped = {};

    data.forEach(record => {
        const subjectName = record.subject?.name || "Unknown Subject";

        if (!grouped[subjectName]) grouped[subjectName] = [];

        grouped[subjectName].push(record);
    });

    for (let subject in grouped) {

        const title = document.createElement("h4");
        title.innerText = subject;
        attendanceContainer.appendChild(title);

        const table = document.createElement("table");

        table.innerHTML = `
            <thead>
                <tr>
                    <th>Student Name</th>
                    <th>Email</th>
                    <th>Enrollment</th>
                    <th>Course</th>
                    <th>Semester</th>
                    <th>Date & Time</th>
                </tr>
            </thead>
            <tbody></tbody>
        `;

        const tbody = table.querySelector("tbody");

        grouped[subject].forEach(a => {

 const row = document.createElement("tr");

 const username = a.student?.username || "-";
 const email = a.student?.email || "-";
 const enrollment = a.student?.enrollment || "-";
 const course = a.student?.course?.name || "-";
 const semester = a.student?.semester?.name || "-";
 const time = a.scannedAt? new Date(a.scannedAt).toLocaleString() : "-";

 row.innerHTML = `
   <td>${username}</td>
   <td>${email}</td>
   <td>${enrollment}</td>
   <td>${course}</td>
   <td>${semester}</td>
   <td>${time}</td>
 `;

 tbody.appendChild(row);

});

        attendanceContainer.appendChild(table);
    }
}

        loadAttendance(); // auto load on page open
    }

});


/* =====================================================
   FORM HANDLERS
===================================================== */
document.getElementById("registerForm")?.addEventListener("submit", e => {
    e.preventDefault();
    registerUser();
});

document.getElementById("loginForm")?.addEventListener("submit", e => {
    e.preventDefault();
    login();
});



/* ================= ADMIN LOGIN ================= */

async function adminLogin() {
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    const res = await fetch(`${BASE_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
        alert("Login failed");
        return;
    }

    // ✅ SAVE TOKEN + ROLE
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", "admin");

    alert("Login successful");
    window.location.href = "admin-dashboard.html";
}

async function loadUsers() {
    const table = document.getElementById("userTable");
    if (!table) return;

    const res = await fetch(`${BASE_URL}/api/admin/users`, {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    });

    if (res.status === 401) {
        alert("Session expired. Login again.");
        window.location.href = "admin-login.html";
        return;
    }

    const users = await res.json();
    window.allUsers = users;
    renderUsers(users);
}


function renderUsers(users) {
    const table = document.getElementById("userTable");

    table.innerHTML = users.map(u => `
        <tr>
            <td>${u.username}</td>
            <td>${u.email}</td>
            <td>${u.role}</td>
            <td>
                <button onclick="deleteUser('${u._id}')">Delete</button>
            </td>
        </tr>
    `).join("");
}

async function addUser() {

    const username = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();
    const mobile = document.getElementById("mobile").value.trim();
    const role = document.getElementById("role").value;

    const enrollment = document.getElementById("enrollment")?.value.trim();
    const course = document.getElementById("course")?.value;
    const semester = document.getElementById("semester")?.value;

    if (!username || !email || !password || !mobile) {
        alert("All fields required");
        return;
    }

    if (role === "student" && (!enrollment || !course || !semester)) {
        alert("Enrollment, Course & Semester required for students");
        return;
    }

    const res = await fetch(`${BASE_URL}/api/admin/users`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
            username,
            email,
            password,
            mobile,
            role,
            enrollment,
            course,
            semester
        })
    });

    const data = await res.json();

    if (!res.ok) {
        alert(data.message || data.msg || "Failed to add user");
        return;
    }

    alert("✅ User added successfully");

    // clear form
document.getElementById("name").value = "";
document.getElementById("email").value = "";
document.getElementById("password").value = "";
document.getElementById("mobile").value = "";
document.getElementById("role").value = "";

if (document.getElementById("enrollment"))
    document.getElementById("enrollment").value = "";

if (document.getElementById("course"))
    document.getElementById("course").value = "";

if (document.getElementById("semester"))
    document.getElementById("semester").value = "";

    loadUsers();
}


async function deleteUser(id) {
    if (!confirm("Are you sure you want to delete this user?"))
        return;

    await fetch(`${BASE_URL}/api/admin/users/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
        }
    });

    alert("User deleted");
    loadUsers();
}



function searchUsers() {
    const keyword = document
        .getElementById("searchBox")
        .value.toLowerCase();

    const filtered = window.allUsers.filter(u =>
        u.username.toLowerCase().includes(keyword) ||
        u.email.toLowerCase().includes(keyword) ||
        u.role.toLowerCase().includes(keyword)
    );

    renderUsers(filtered);
}


document.addEventListener("DOMContentLoaded", () => {
    if (window.location.pathname.includes("admin-user.html")) {

        const token = localStorage.getItem("token");
        const role = localStorage.getItem("role");

        if (!token || role !== "admin") {
            alert("Admin login required");
            window.location.href = "admin-login.html";
            return;
        }

        loadUsers();
    }
});

/* ================= ADMIN ALL DATA FUNCTIONS ================= */

if (window.location.pathname.includes("admin-all-data.html")) {

    function renderAllUsers(users) {
    const tbody = document.querySelector("#userTable tbody");
    tbody.innerHTML = "";

    users.forEach(u => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${u.username}</td>
            <td>${u.email}</td>
            <td>${u.role}</td>
            <td>${u.mobile || "-"}</td>
            <td>${u.enrollment || "-"}</td>
            <td>${u.semester || "-"}</td>
        `;
        tr.addEventListener("click", () => viewUserDetails(u._id));
        tbody.appendChild(tr);
    });
}

    function filterUsers(role) {
        if (!window.allUsers) return;

        let filtered = allUsers;
        if (role === "student" || role === "teacher") {
            filtered = allUsers.filter(u => u.role === role);
        }

        renderAllUsers(filtered);
    }

    function goBack() {
    window.location.href = "admin-dashboard.html";
}

    async function loadAllUsersForDashboard() {
        try {
            const res = await fetch(`${BASE_URL}/api/admin/users`, {
                headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
            });

            const users = await res.json();
            window.allUsers = users;

            const students = users.filter(u => u.role === "student");
            const teachers = users.filter(u => u.role === "teacher");

            document.getElementById("studentCount").innerText = students.length;
            document.getElementById("teacherCount").innerText = teachers.length;

            renderAllUsers(users);
        } catch (err) {
            console.error(err);
            alert("Could not load users");
        }
    }

    // load data on page open
    loadAllUsersForDashboard();
}


async function viewUserDetails(userId) {
    try {
        const res = await fetch(`${BASE_URL}/api/admin/users/${userId}`, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
        });
        if (!res.ok) {
            alert("Failed to fetch user details");
            return;
        }
        const user = await res.json();
        showUserModal(user);
    } catch (err) {
        console.error(err);
        alert("Error fetching user details");
    }
}

function showUserModal(user) {
    document.getElementById("modalUsername").innerText = user.username;
    document.getElementById("modalEmail").innerText = user.email;
    document.getElementById("modalRole").innerText = user.role;
    document.getElementById("modalMobile").innerText = user.mobile || "-";
    document.getElementById("modalEnrollment").innerText = user.enrollment || "-";
    document.getElementById("modalSemester").innerText = user.semester || "-";

    const ul = document.getElementById("modalAttendance");
    ul.innerHTML = "";
    (user.attendance || []).forEach(a => {
        const li = document.createElement("li");
        li.innerText = `${a.subject} - ${new Date(a.scannedAt).toLocaleString()}`;
        ul.appendChild(li);
    });

    document.getElementById("modalLastLogin").innerText =
        user.lastLogin ? new Date(user.lastLogin).toLocaleString() : "-";

    document.getElementById("userModal").style.display = "block";
}

function closeModal() {
    document.getElementById("userModal").style.display = "none";
}

/* =====================================================
   STUDENT ATTENDANCE CALENDAR
===================================================== */

document.addEventListener("DOMContentLoaded", async () => {

    if (!window.location.pathname.includes("student-dashboard.html")) return;

    const token = localStorage.getItem("token");

    try {

        const res = await fetch(`${API_QR}/student/attendance-calendar`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const events = await res.json();

        const calendarEl = document.getElementById("calendar");

        if (!calendarEl) return;

        const calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: "dayGridMonth",
            height: 500,
            events: events,

            /* STEP 4 – CLICK DATE */
            dateClick: function(info) {

                const selectedDate = info.dateStr;

                const dayEvents = events.filter(e =>
                    e.start.startsWith(selectedDate)
                );

                const list = document.getElementById("attendanceList");
                list.innerHTML = "";

                if (dayEvents.length === 0) {
                    list.innerHTML = "<li>No lectures</li>";
                }

                dayEvents.forEach(e => {

                    const li = document.createElement("div");
                    li.classList.add("lecture-card");

                    li.innerText = e.title;

                    if (e.color === "green") {
                        li.classList.add("present");
                    } else {
                    li.classList.add("absent");
                    }

                    list.appendChild(li);

                });

                document.getElementById("modalDate").innerText =
                    "Attendance - " + selectedDate;

                document.getElementById("attendanceModal").style.display = "block";
            }
        });

        calendar.render();

    } catch (err) {
        console.error("Calendar error:", err);
    }

});


/* CLOSE ATTENDANCE MODAL */

document.addEventListener("DOMContentLoaded", () => {

    const closeBtn = document.getElementById("closeModal");

    if (closeBtn) {
        closeBtn.onclick = () => {
            document.getElementById("attendanceModal").style.display = "none";
        };
    }

});


/* =====================================================
   ADMIN ATTENDANCE HISTORY
===================================================== */

document.addEventListener("DOMContentLoaded", async () => {

    if (!window.location.pathname.includes("admin-attendance.html")) return;

const token = localStorage.getItem("token");
const role = localStorage.getItem("role");

if (!token || role !== "admin") {
    alert("Admin login required");
    window.location.href = "admin-login.html";
    return;
}

    try {

        const res = await fetch(`${BASE_URL}/api/admin/attendance`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        attendanceData = await res.json();

populateFilters(attendanceData);
renderAttendance(attendanceData);

        const container = document.getElementById("attendanceContainer");

        if (!data.length) {
            container.innerHTML = "<p>No attendance found</p>";
            return;
        }

        const grouped = {};

        data.forEach(a => {
            const subject = a.subject?.name || "Unknown Subject";

            if (!grouped[subject]) grouped[subject] = [];

            grouped[subject].push(a);
        });

        container.innerHTML = "";

        for (let subject in grouped) {

            const title = document.createElement("h3");
            title.innerText = subject;
            container.appendChild(title);

            const table = document.createElement("table");
            table.classList.add("attendance-table");

            table.innerHTML = `
                <thead>
                    <tr>
                        <th>Student</th>
                        <th>Email</th>
                        <th>Enrollment</th>
                        <th>Course</th>
                        <th>Semester</th>
                        <th>Phone</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody></tbody>
            `;

            const tbody = table.querySelector("tbody");

            grouped[subject].forEach(a => {

                const row = document.createElement("tr");

                const username = a.student?.username || "Unknown";
                const email = a.student?.email || "-";

row.innerHTML = `
<td>${a.student?.username || "Unknown"}</td>
<td>${a.student?.email || "-"}</td>
<td>${a.student?.enrollment || "-"}</td>
<td>${a.student?.course?.name || "-"}</td>
<td>${a.student?.semester?.name || "-"}</td>
<td>${a.student?.mobile || "-"}</td>
<td>${new Date(a.scannedAt).toLocaleString()}</td>
`;

                tbody.appendChild(row);

            });

            container.appendChild(table);
        }

    } catch (err) {
        console.error(err);
    }

});

function renderAttendance(data){

const container = document.getElementById("attendanceContainer");
container.innerHTML = "";

const grouped = {};

data.forEach(a => {

const subject = a.subject?.name || "Unknown Subject";

if(!grouped[subject]) grouped[subject] = [];

grouped[subject].push(a);

});

for(let subject in grouped){

const title = document.createElement("h3");
title.innerText = subject;

container.appendChild(title);

const table = document.createElement("table");

table.innerHTML = `
<thead>
<tr>
<th>Student</th>
<th>Email</th>
<th>Enrollment</th>
<th>Course</th>
<th>Semester</th>
<th>Phone</th>
<th>Date</th>
</tr>
</thead>
<tbody></tbody>
`;

const tbody = table.querySelector("tbody");

grouped[subject].forEach(a=>{

const row = document.createElement("tr");

row.innerHTML = `
<td>${a.student?.username || "Unknown"}</td>
<td>${a.student?.email || "-"}</td>
<td>${a.student?.enrollment || "-"}</td>
<td>${a.student?.course?.name || "-"}</td>
<td>${a.student?.semester?.name || "-"}</td>
<td>${a.student?.mobile || "-"}</td>
<td>${new Date(a.scannedAt).toLocaleString()}</td>
`;

tbody.appendChild(row);

});

container.appendChild(table);

}

}

function populateFilters(data){

const courseSet = new Set();
const semesterSet = new Set();
const subjectSet = new Set();

data.forEach(a=>{

if(a.student?.course?.name) courseSet.add(a.student.course.name);
if(a.student?.semester?.name) semesterSet.add(a.student.semester.name);
if(a.subject?.name) subjectSet.add(a.subject.name);

});

const courseFilter = document.getElementById("courseFilter");
courseSet.forEach(c=>{
courseFilter.innerHTML += `<option value="${c}">${c}</option>`;
});

const semesterFilter = document.getElementById("semesterFilter");
semesterSet.forEach(s=>{
semesterFilter.innerHTML += `<option value="${s}">${s}</option>`;
});

const subjectFilter = document.getElementById("subjectFilter");
subjectSet.forEach(s=>{
subjectFilter.innerHTML += `<option value="${s}">${s}</option>`;
});

}

function applyFilters(){

const course = document.getElementById("courseFilter").value;
const semester = document.getElementById("semesterFilter").value;
const subject = document.getElementById("subjectFilter").value;

const filtered = attendanceData.filter(a=>{

return (!course || a.student?.course?.name === course) &&
(!semester || a.student?.semester?.name === semester) &&
(!subject || a.subject?.name === subject);

});

renderAttendance(filtered);

}

function resetFilters(){
document.getElementById("courseFilter").value="";
document.getElementById("semesterFilter").value="";
document.getElementById("subjectFilter").value="";
renderAttendance(attendanceData);
}

function exportCSV(){

if(!attendanceData || attendanceData.length === 0){
alert("No attendance data available to export");
return;
}

let csv = "Student,Email,Enrollment,Course,Semester,Phone,Subject,Date\n";

attendanceData.forEach(a=>{

csv += `${a.student?.username || ""},${a.student?.email || ""},${a.student?.enrollment || ""},${a.student?.course?.name || ""},${a.student?.semester?.name || ""},${a.student?.mobile || ""},${a.subject?.name || ""},${new Date(a.scannedAt).toLocaleString()}\n`;

});

const blob = new Blob([csv], { type: "text/csv" });
const url = window.URL.createObjectURL(blob);

const link = document.createElement("a");
link.href = url;
link.download = "attendance.csv";
link.click();

window.URL.revokeObjectURL(url);

}

async function loadAnalytics(){

const token = localStorage.getItem("token");

const res = await fetch(`${BASE_URL}/api/admin/analytics`,{
headers:{
Authorization:`Bearer ${token}`
}
});

const data = await res.json();

console.log("Analytics Data:", data);

document.getElementById("totalStudents").textContent = data.totalStudents;
document.getElementById("totalTeachers").textContent = data.totalTeachers;
document.getElementById("totalClasses").textContent = data.totalClasses;

}

if(document.getElementById("totalStudents")){
loadAnalytics();
}

document.getElementById("goExportPageBtn").addEventListener("click", () => {
  // Navigate to the teacher CSV export page
  window.location.href = "teacher-export.html";
});