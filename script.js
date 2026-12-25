// ============================================
// STUDENT HELP HUB - BACKEND CONNECTION
// Load this AFTER script.js. Functions here replace
// the browser-only versions with the same names.
// ============================================

// Remove old browser-only accounts (they stored plain passwords)
localStorage.removeItem("studentUsers");
localStorage.removeItem("adminUsers");

// An old login without a server token is no longer valid
if (!localStorage.getItem("token")) {
  localStorage.removeItem("loggedInStudent");
}

async function api(path, { body, token } = {}) {
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(path, {
      method: body ? "POST" : "GET",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error("Cannot reach the server. Please try again.");
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function valueOf(id) {
  return document.getElementById(id).value;
}

function setText(id, text) {
  const element = document.getElementById(id);
  if (element) element.textContent = text;
}

// ---------- Student ----------

async function registerStudent(event) {
  event.preventDefault();

  const name = valueOf("registerName").trim();
  const email = valueOf("registerEmail").trim().toLowerCase();
  const password = valueOf("registerPassword");

  if (!email) {
    setText("registerMessage", "Please enter your email.");
    return;
  }

  if (password.length < 8) {
    setText("registerMessage", "Password must contain at least 8 characters.");
    return;
  }

  if (password !== valueOf("confirmPassword")) {
    setText("registerMessage", "Passwords do not match.");
    return;
  }

  try {
    // The server needs a username without "@", so build one from the email
    await api("/api/auth/register", {
      body: { name, email, password, username: email.replace("@", "_at_") },
    });

    document.getElementById("registerForm").reset();
    showLogin();
    setText("loginMessage", "Account created successfully! Please login.");
  } catch (error) {
    setText("registerMessage", error.message);
  }
}

async function loginStudent(event) {
  event.preventDefault();

  try {
    const data = await api("/api/auth/login", {
      body: {
        username: valueOf("loginEmail").trim().toLowerCase(),
        password: valueOf("loginPassword"),
      },
    });

    if (data.user.role !== "student") {
      setText("loginMessage", "Please use the admin login.");
      return;
    }

    sessionStorage.clear();

    const student = {
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
    };

    localStorage.setItem("token", data.token);
    localStorage.setItem("loggedInStudent", JSON.stringify(student));

    document.getElementById("loginForm").reset();
    openWebsite(student);
  } catch (error) {
    setText("loginMessage", error.message);
  }
}

// ---------- Admin ----------

async function registerAdmin(event) {
  event.preventDefault();

  const password = valueOf("adminRegisterPassword");

  if (password !== valueOf("adminConfirmPassword")) {
    setText("adminRegisterMessage", "Passwords do not match.");
    return;
  }

  try {
    await api("/api/auth/admin-register", {
      body: {
        name: valueOf("adminRegisterName").trim(),
        username: valueOf("adminRegisterUsername").trim(),
        email: valueOf("adminRegisterEmail").trim().toLowerCase(),
        password,
        registrationCode: valueOf("adminRegisterCode").trim(),
      },
    });

    backToAdminLogin();
    setText("adminMessage", "Admin registration successful! Please login.");
  } catch (error) {
    setText("adminRegisterMessage", error.message);
  }
}

async function adminLogin(event) {
  event.preventDefault();

  try {
    const data = await api("/api/auth/login", {
      body: {
        username: valueOf("adminUsername").trim(),
        password: valueOf("adminPassword"),
      },
    });

    if (data.user.role !== "admin") {
      setText("adminMessage", "This account is not an administrator.");
      return;
    }

    localStorage.removeItem("loggedInStudent");
    localStorage.removeItem("token");

    sessionStorage.setItem("adminToken", data.token);
    sessionStorage.setItem("adminLoggedIn", "true");
    sessionStorage.setItem("loggedInAdmin", JSON.stringify(data.user));

    document.getElementById("loginPage").hidden = true;
    document.querySelector(".app-container").hidden = true;
    document.getElementById("adminLoginSection").hidden = true;
    document.getElementById("adminDashboardSection").hidden = false;
    document.getElementById("adminLoginForm").reset();

    updateAdminStats();

    document.getElementById("adminResult").innerHTML = `
      <h2>Welcome, ${escapeHTML(data.user.name)}!</h2>
      <p>Choose a management option to continue.</p>
    `;
  } catch (error) {
    setText("adminMessage", error.message);
  }
}

// Controls what the page shows. The server checks the token itself.
function isAdmin() {
  return (
    sessionStorage.getItem("adminLoggedIn") === "true" &&
    Boolean(sessionStorage.getItem("adminToken"))
  );
}

async function fetchStudents() {
  const data = await api("/api/admin/students", {
    token: sessionStorage.getItem("adminToken"),
  });
  return data.students;
}

async function displayAdminStudents() {
  if (!requireAdmin()) return;

  const result = document.getElementById("adminResult");

  try {
    const students = await fetchStudents();

    const rows = students
      .map(
        (student) => `
          <tr>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(student.email)}</td>
          </tr>`,
      )
      .join("");

    result.innerHTML = `
      <h2>Registered Students</h2>
      <p>Total students: ${students.length}</p>
      <table>
        <thead><tr><th>Name</th><th>Email</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='2'>No students registered.</td></tr>"}</tbody>
      </table>
    `;
  } catch (error) {
    result.textContent = error.message;
  }
}

async function updateAdminStats() {
  if (!isAdmin()) return;

  setText("adminTotalNotes", loadData("studentNotes", []).length);
  setText("adminTotalTasks", loadData("studentTasks", []).length);
  setText("adminTotalSubjects", getAllSubjects().length);
  setText("adminTotalQuizzes", loadData("studentQuizzes", []).length);

  try {
    setText("adminTotalStudents", (await fetchStudents()).length);
  } catch (error) {
    setText("adminTotalStudents", "?");
  }
}

// ---------- Small additions to existing functions ----------

const originalReports = displayAdminReports;
displayAdminReports = async function () {
  originalReports();

  try {
    const count = (await fetchStudents()).length;
    const first = document.querySelector("#adminResult p");
    if (first) first.textContent = `Total Students: ${count}`;
  } catch (error) {
    console.error(error.message);
  }
};

const originalLogout = logout;
logout = function () {
  originalLogout();
  if (!localStorage.getItem("loggedInStudent")) {
    localStorage.removeItem("token");
  }
};

const originalAdminLogout = adminLogout;
adminLogout = function () {
  originalAdminLogout();
  if (sessionStorage.getItem("adminLoggedIn") !== "true") {
    sessionStorage.removeItem("adminToken");
  }
};
