// ============================================
// STUDENT HELP HUB - COMPLETE JAVASCRIPT
// ADMIN MANAGEMENT + STUDENT PERMISSIONS
// ============================================

// ============================================
// STORAGE
// ============================================

function loadData(key, defaultValue) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : defaultValue;
  } catch (error) {
    return defaultValue;
  }
}

let users = loadData("studentUsers", []);
let savedNotes = loadData("studentNotes", []);
let savedTasks = loadData("studentTasks", []);
let adminUsers = loadData("adminUsers", []);
let savedSubjects = loadData("studentSubjects", []);
let savedQuizzes = loadData("studentQuizzes", []);
let quizResults = loadData("studentQuizResults", []);

let savedProfile = loadData("studentProfile", {
  name: "",
  course: "",
  year: "",
});

let darkMode = localStorage.getItem("darkMode") === "true";

let editingNoteId = null;
let editingMaterialId = null;
let editingSubjectName = null;
let editingQuizId = null;

let selectedCategory = "All";
let showOnlyBookmarks = false;

// Default subjects
const DEFAULT_SUBJECTS = [
  "Python",
  "Java",
  "Data Structures",
  "Algorithms",
  "Mathematics",
  "Computer Networks",
  "Other",
];

// ============================================
// ADMIN SECURITY SETTINGS
// ============================================

const ADMIN_REGISTRATION_CODE = "SHH-ADMIN-2026";

function isAdmin() {
  if (sessionStorage.getItem("adminLoggedIn") !== "true") {
    return false;
  }

  let admin;

  try {
    admin = JSON.parse(sessionStorage.getItem("loggedInAdmin"));
  } catch (error) {
    return false;
  }

  if (!admin || !admin.username || !admin.id) {
    return false;
  }

  if (
    String(admin.id) === "demo-admin" &&
    admin.username.toLowerCase() === "admin"
  ) {
    return true;
  }

  adminUsers = loadData("adminUsers", []);

  return adminUsers.some(
    (registeredAdmin) =>
      String(registeredAdmin.id) === String(admin.id) &&
      registeredAdmin.username.toLowerCase() === admin.username.toLowerCase(),
  );
}

function requireAdmin() {
  if (!isAdmin()) {
    alert("Access denied! Only administrators can perform this action.");
    return false;
  }

  return true;
}

function isStudent() {
  return loadData("loggedInStudent", null) !== null && !isAdmin();
}

// ============================================
// HTML SECURITY
// ============================================

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

// ============================================
// SAVE HELPERS
// ============================================

function saveUsers() {
  localStorage.setItem("studentUsers", JSON.stringify(users));
}

function saveNotes() {
  localStorage.setItem("studentNotes", JSON.stringify(savedNotes));
}

function saveTasks() {
  localStorage.setItem("studentTasks", JSON.stringify(savedTasks));
}

function saveAdminUsers() {
  localStorage.setItem("adminUsers", JSON.stringify(adminUsers));
}

function saveSubjects() {
  localStorage.setItem("studentSubjects", JSON.stringify(savedSubjects));
}

function saveQuizzes() {
  localStorage.setItem("studentQuizzes", JSON.stringify(savedQuizzes));
}

function saveQuizResults() {
  localStorage.setItem("studentQuizResults", JSON.stringify(quizResults));
}

// ============================================
// SUBJECT HELPERS
// ============================================

function getAllSubjects() {
  savedSubjects = loadData("studentSubjects", []);

  return [...new Set([...DEFAULT_SUBJECTS, ...savedSubjects])];
}

function updateSubjectDropdowns() {
  const subjects = getAllSubjects();

  const dropdowns = [
    document.getElementById("adminMaterialCategory"),
    document.getElementById("noteCategory"),
    document.getElementById("categoryFilter"),
  ];

  dropdowns.forEach((dropdown) => {
    if (!dropdown) return;

    const previousValue = dropdown.value;

    const isFilter = dropdown.id === "categoryFilter";

    dropdown.innerHTML = isFilter
      ? '<option value="All">All Subjects</option>'
      : '<option value="">Select Subject</option>';

    subjects.forEach((subject) => {
      const option = document.createElement("option");
      option.value = subject;
      option.textContent = subject;
      dropdown.appendChild(option);
    });

    if (
      subjects.includes(previousValue) ||
      (isFilter && previousValue === "All")
    ) {
      dropdown.value = previousValue;
    }
  });
}

// ============================================
// STUDENT LOGIN AND REGISTRATION
// ============================================

function showLogin() {
  document.getElementById("loginForm").hidden = false;
  document.getElementById("registerForm").hidden = true;

  document.getElementById("loginTab").classList.add("active");
  document.getElementById("registerTab").classList.remove("active");

  document.getElementById("loginMessage").textContent = "";
}

function showRegister() {
  document.getElementById("loginForm").hidden = true;
  document.getElementById("registerForm").hidden = false;

  document.getElementById("registerTab").classList.add("active");
  document.getElementById("loginTab").classList.remove("active");

  document.getElementById("registerMessage").textContent = "";
}

function registerStudent(event) {
  event.preventDefault();

  const name = document.getElementById("registerName").value.trim();
  const email = document
    .getElementById("registerEmail")
    .value.trim()
    .toLowerCase();
  const password = document.getElementById("registerPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const message = document.getElementById("registerMessage");

  if (name.length < 2) {
    message.textContent = "Please enter a valid name.";
    return;
  }

  if (password.length < 6) {
    message.textContent = "Password must contain at least 6 characters.";
    return;
  }

  if (password !== confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }

  users = loadData("studentUsers", []);

  if (users.some((user) => user.email === email)) {
    message.textContent = "Account already exists. Please login.";
    return;
  }

  users.push({
    id: Date.now(),
    name,
    email,
    password,
  });

  saveUsers();

  document.getElementById("registerForm").reset();

  showLogin();

  document.getElementById("loginMessage").textContent =
    "Account created successfully! Please login.";
}

function loginStudent(event) {
  event.preventDefault();

  const email = document
    .getElementById("loginEmail")
    .value.trim()
    .toLowerCase();
  const password = document.getElementById("loginPassword").value;

  users = loadData("studentUsers", []);

  const user = users.find(
    (student) => student.email === email && student.password === password,
  );

  if (!user) {
    document.getElementById("loginMessage").textContent =
      "Invalid email or password.";
    return;
  }

  const student = {
    id: user.id,
    name: user.name,
    email: user.email,
  };

  sessionStorage.removeItem("adminLoggedIn");
  sessionStorage.removeItem("loggedInAdmin");

  localStorage.setItem("loggedInStudent", JSON.stringify(student));

  document.getElementById("loginForm").reset();

  openWebsite(student);
}

function togglePassword() {
  const input = document.getElementById("loginPassword");

  input.type = document.getElementById("showPassword").checked
    ? "text"
    : "password";
}

// ============================================
// OPEN AND CLOSE WEBSITE
// ============================================

function openWebsite(student) {
  if (isAdmin()) {
    alert("Administrators cannot access the student dashboard.");
    return;
  }

  document.getElementById("loginPage").hidden = true;
  document.getElementById("adminLoginSection").hidden = true;
  document.getElementById("adminDashboardSection").hidden = true;

  document.querySelector(".app-container").hidden = false;

  const profileOwner = loadData("profileOwner", null);

  if (!profileOwner || String(profileOwner.id) !== String(student.id)) {
    savedProfile = {
      name: student.name,
      course: "",
      year: "",
    };

    localStorage.setItem("studentProfile", JSON.stringify(savedProfile));

    localStorage.setItem("profileOwner", JSON.stringify({ id: student.id }));
  } else {
    savedProfile = loadData("studentProfile", {
      name: student.name,
      course: "",
      year: "",
    });
  }

  document.getElementById("welcomeName").textContent =
    savedProfile.name || student.name;

  updateNoteUploadPermission();
  updateSubjectDropdowns();
  applyDarkMode();

  showPage("dashboard");

  displayProfile();
  displayNotes();
  displayTasks();
  displayBookmarks();
  displayStudentQuizzes();
  updateStats();
}

function logout() {
  if (!confirm("Are you sure you want to logout?")) return;

  localStorage.removeItem("loggedInStudent");

  document.querySelector(".app-container").hidden = true;
  document.getElementById("loginPage").hidden = false;

  document.getElementById("loginForm").reset();
  document.getElementById("loginMessage").textContent = "";

  showLogin();
}

// ============================================
// ADMIN LOGIN PAGE
// ============================================

function showAdminLogin() {
  document.getElementById("loginPage").hidden = true;
  document.querySelector(".app-container").hidden = true;
  document.getElementById("adminDashboardSection").hidden = true;
  document.getElementById("adminLoginSection").hidden = false;

  document.getElementById("adminLoginForm").reset();
  document.getElementById("adminMessage").textContent = "";

  document.getElementById("adminLoginBox").hidden = false;
  document.getElementById("adminRegisterBox").hidden = true;
}

function showAdminRegister() {
  document.getElementById("adminLoginBox").hidden = true;
  document.getElementById("adminRegisterBox").hidden = false;

  document.getElementById("adminRegisterForm").reset();
  document.getElementById("adminRegisterMessage").textContent = "";
}

function backToAdminLogin() {
  document.getElementById("adminRegisterBox").hidden = true;
  document.getElementById("adminLoginBox").hidden = false;

  document.getElementById("adminRegisterForm").reset();
  document.getElementById("adminRegisterMessage").textContent = "";
}

// ============================================
// ADMIN REGISTRATION
// ============================================

function registerAdmin(event) {
  event.preventDefault();

  const name = document.getElementById("adminRegisterName").value.trim();
  const username = document
    .getElementById("adminRegisterUsername")
    .value.trim();
  const email = document
    .getElementById("adminRegisterEmail")
    .value.trim()
    .toLowerCase();
  const password = document.getElementById("adminRegisterPassword").value;
  const confirmPassword = document.getElementById("adminConfirmPassword").value;
  const authorizationCode = document
    .getElementById("adminRegisterCode")
    .value.trim();

  const message = document.getElementById("adminRegisterMessage");

  adminUsers = loadData("adminUsers", []);

  if (authorizationCode !== ADMIN_REGISTRATION_CODE) {
    message.textContent = "Invalid admin authorization code.";
    return;
  }

  if (name.length < 2 || username.length < 3 || !email) {
    message.textContent = "Enter a valid name, username and email.";
    return;
  }

  if (password.length < 12) {
    message.textContent = "Admin password must contain at least 12 characters.";
    return;
  }

  if (password !== confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }

  const exists = adminUsers.some(
    (admin) =>
      admin.username.toLowerCase() === username.toLowerCase() ||
      admin.email.toLowerCase() === email,
  );

  if (exists) {
    message.textContent = "Username or email already exists.";
    return;
  }

  adminUsers.push({
    id: Date.now(),
    name,
    username,
    email,
    password,
  });

  saveAdminUsers();

  document.getElementById("adminRegisterForm").reset();

  backToAdminLogin();

  document.getElementById("adminMessage").textContent =
    "Admin registration successful! Please login.";
}

// ============================================
// ADMIN LOGIN
// ============================================

function adminLogin(event) {
  event.preventDefault();

  const username = document.getElementById("adminUsername").value.trim();
  const password = document.getElementById("adminPassword").value;

  adminUsers = loadData("adminUsers", []);

  const demoAdmin =
    username.toLowerCase() === "admin" && password === "Admin@123";

  const registeredAdmin = adminUsers.find(
    (admin) =>
      admin.username.toLowerCase() === username.toLowerCase() &&
      admin.password === password,
  );

  if (!demoAdmin && !registeredAdmin) {
    document.getElementById("adminMessage").textContent =
      "Invalid admin username or password.";
    return;
  }

  const admin = registeredAdmin || {
    id: "demo-admin",
    name: "Administrator",
    username: "admin",
  };

  localStorage.removeItem("loggedInStudent");

  sessionStorage.setItem("adminLoggedIn", "true");

  sessionStorage.setItem(
    "loggedInAdmin",
    JSON.stringify({
      id: admin.id,
      name: admin.name,
      username: admin.username,
    }),
  );

  document.getElementById("loginPage").hidden = true;
  document.querySelector(".app-container").hidden = true;
  document.getElementById("adminLoginSection").hidden = true;
  document.getElementById("adminDashboardSection").hidden = false;

  document.getElementById("adminLoginForm").reset();

  updateAdminStats();

  document.getElementById("adminResult").innerHTML = `
    <h2>Welcome, ${escapeHTML(admin.name)}!</h2>
    <p>You are logged in as an administrator.</p>
    <p>Choose a management option to continue.</p>
  `;
}

function adminLogout() {
  if (!isAdmin()) {
    alert("No active administrator session.");
    return;
  }

  if (!confirm("Logout from admin dashboard?")) return;

  sessionStorage.removeItem("adminLoggedIn");
  sessionStorage.removeItem("loggedInAdmin");

  document.getElementById("adminDashboardSection").hidden = true;
  document.getElementById("adminLoginSection").hidden = true;
  document.getElementById("loginPage").hidden = false;
  document.querySelector(".app-container").hidden = true;

  showLogin();
}

// ============================================
// ADMIN STATISTICS
// ============================================

function updateAdminStats() {
  if (!isAdmin()) return;

  users = loadData("studentUsers", []);
  savedNotes = loadData("studentNotes", []);
  savedTasks = loadData("studentTasks", []);
  savedQuizzes = loadData("studentQuizzes", []);

  document.getElementById("adminTotalStudents").textContent = users.length;
  document.getElementById("adminTotalNotes").textContent = savedNotes.length;
  document.getElementById("adminTotalTasks").textContent = savedTasks.length;

  const subjectCount = document.getElementById("adminTotalSubjects");
  const quizCount = document.getElementById("adminTotalQuizzes");

  if (subjectCount) subjectCount.textContent = getAllSubjects().length;
  if (quizCount) quizCount.textContent = savedQuizzes.length;
}

// ============================================
// ADMIN MANAGEMENT NAVIGATION
// ============================================

function adminTask(task) {
  if (!requireAdmin()) return;

  switch (task) {
    case "students":
      displayAdminStudents();
      break;

    case "subjects":
    case "uploaded-subjects":
      displayAdminSubjects();
      break;

    case "add-subject":
      displayAddSubjectForm();
      break;

    case "materials":
    case "uploaded-materials":
      displayAdminMaterials();
      break;

    case "upload-material":
      displayAdminMaterials(true);
      break;

    case "quizzes":
    case "uploaded-quizzes":
      displayAdminQuizzes();
      break;

    case "add-quiz":
      displayAddQuizForm();
      break;

    case "quiz-results":
      displayQuizResults();
      break;

    case "reports":
      displayAdminReports();
      break;

    default:
      alert("Management option not found.");
  }
}

// ============================================
// ADMIN STUDENT MANAGEMENT
// ============================================

function displayAdminStudents() {
  if (!requireAdmin()) return;

  users = loadData("studentUsers", []);

  document.getElementById("adminResult").innerHTML = `
    <h2>Registered Students</h2>
    <p>Total students: ${users.length}</p>

    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
        </tr>
      </thead>

      <tbody>
        ${
          users
            .map(
              (user) => `
            <tr>
              <td>${escapeHTML(user.name)}</td>
              <td>${escapeHTML(user.email)}</td>
            </tr>
          `,
            )
            .join("") || "<tr><td colspan='2'>No students registered.</td></tr>"
        }
      </tbody>
    </table>
  `;
}

// ============================================
// SUBJECT MANAGEMENT
// ============================================

function displayAddSubjectForm() {
  if (!requireAdmin()) return;

  const result = document.getElementById("adminResult");

  result.innerHTML = `
    <h2>Subject Management</h2>

    <div class="form-card">
      <h3>${editingSubjectName ? "Edit Subject" : "Add New Subject"}</h3>

      <form id="adminSubjectForm">
        <label>Subject Name</label>
        <input
          id="adminSubjectName"
          type="text"
          required
          maxlength="60"
          placeholder="Enter subject name"
        />

        <button class="primary-btn" type="submit">
          ${editingSubjectName ? "Update Subject" : "Add Subject"}
        </button>

        <button type="button" class="secondary-btn" id="cancelSubjectEdit">
          Cancel
        </button>
      </form>
    </div>

    <button type="button" data-admin-action="uploaded-subjects">
      View Uploaded Subjects
    </button>
  `;

  if (editingSubjectName) {
    document.getElementById("adminSubjectName").value = editingSubjectName;
  }

  document
    .getElementById("adminSubjectForm")
    .addEventListener("submit", saveSubject);

  document.getElementById("cancelSubjectEdit").addEventListener("click", () => {
    editingSubjectName = null;
    displayAdminSubjects();
  });
}

function saveSubject(event) {
  event.preventDefault();

  if (!requireAdmin()) return;

  const name = document.getElementById("adminSubjectName").value.trim();

  if (name.length < 2) {
    alert("Enter a valid subject name.");
    return;
  }

  savedSubjects = loadData("studentSubjects", []);

  const duplicate = getAllSubjects().some(
    (subject) =>
      subject.toLowerCase() === name.toLowerCase() &&
      subject.toLowerCase() !== String(editingSubjectName || "").toLowerCase(),
  );

  if (duplicate) {
    alert("This subject already exists.");
    return;
  }

  if (editingSubjectName) {
    const oldName = editingSubjectName;

    const index = savedSubjects.findIndex((subject) => subject === oldName);

    if (index === -1) {
      alert("Default subjects cannot be edited.");
      editingSubjectName = null;
      displayAdminSubjects();
      return;
    }

    savedSubjects[index] = name;

    savedNotes = loadData("studentNotes", []);
    savedNotes.forEach((note) => {
      if (note.category === oldName) note.category = name;
    });

    saveNotes();

    editingSubjectName = null;

    alert("Subject updated successfully!");
  } else {
    savedSubjects.push(name);
    alert("Subject added successfully!");
  }

  saveSubjects();
  updateSubjectDropdowns();
  updateAdminStats();
  displayAdminSubjects();
}

function displayAdminSubjects() {
  if (!requireAdmin()) return;

  savedSubjects = loadData("studentSubjects", []);

  const subjects = getAllSubjects();

  document.getElementById("adminResult").innerHTML = `
    <h2>Uploaded Subjects</h2>

    <p>Total subjects: ${subjects.length}</p>

    <button class="primary-btn" data-admin-action="add-subject">
      + Add Subject
    </button>

    <div class="card-grid">
      ${subjects
        .map(
          (subject) => `
        <div class="note-card">
          <h3>${escapeHTML(subject)}</h3>

          <p>
            Materials:
            ${loadData("studentNotes", []).filter((note) => note.category === subject).length}
          </p>

          ${
            savedSubjects.includes(subject)
              ? `
                <div class="card-actions">
                  <button data-subject-edit="${escapeHTML(subject)}">Edit</button>
                  <button data-subject-delete="${escapeHTML(subject)}">Delete</button>
                </div>
              `
              : "<small>Default subject</small>"
          }
        </div>
      `,
        )
        .join("")}
    </div>
  `;
}

function editSubject(name) {
  if (!requireAdmin()) return;

  editingSubjectName = name;
  displayAddSubjectForm();
}

function deleteSubject(name) {
  if (!requireAdmin()) return;

  if (DEFAULT_SUBJECTS.includes(name)) {
    alert("Default subjects cannot be deleted.");
    return;
  }

  savedNotes = loadData("studentNotes", []);

  if (savedNotes.some((note) => note.category === name)) {
    alert(
      "This subject has study materials. Change or delete those materials first.",
    );
    return;
  }

  if (!confirm(`Delete subject "${name}"?`)) return;

  savedSubjects = loadData("studentSubjects", []);
  savedSubjects = savedSubjects.filter((subject) => subject !== name);

  saveSubjects();
  updateSubjectDropdowns();
  updateAdminStats();
  displayAdminSubjects();
}

// ============================================
// STUDY MATERIAL MANAGEMENT
// ============================================

function displayAdminMaterials(showForm = false) {
  if (!requireAdmin()) return;

  const result = document.getElementById("adminResult");

  savedNotes = loadData("studentNotes", []);

  updateSubjectDropdowns();

  result.innerHTML = `
    <h2>Study Material Management</h2>

    <button class="primary-btn" id="showMaterialForm">
      + Upload Study Material
    </button>

    <button class="secondary-btn" id="showMaterialList">
      View Uploaded Materials
    </button>

    <div id="adminMaterialFormArea" ${showForm ? "" : "hidden"}></div>

    <hr>

    <h3>Uploaded Materials</h3>
    <div id="adminMaterialsList"></div>
  `;

  document.getElementById("showMaterialForm").addEventListener("click", () => {
    createMaterialForm();
  });

  document.getElementById("showMaterialList").addEventListener("click", () => {
    displayAdminMaterialsList();
  });

  if (showForm || editingMaterialId !== null) {
    createMaterialForm();
  }

  displayAdminMaterialsList();
}

function createMaterialForm() {
  if (!requireAdmin()) return;

  const area = document.getElementById("adminMaterialFormArea");

  if (!area) return;

  area.hidden = false;

  const material =
    editingMaterialId !== null
      ? loadData("studentNotes", []).find(
          (note) => String(note.id) === String(editingMaterialId),
        )
      : null;

  area.innerHTML = `
    <div class="form-card">
      <h3>${material ? "Edit Study Material" : "Upload New Study Material"}</h3>

      <form id="adminMaterialForm">
        <label>Material Title</label>
        <input id="adminMaterialTitle" required maxlength="120"
          placeholder="Enter material title" />

        <label>Subject</label>
        <select id="adminMaterialCategory" required>
          <option value="">Select Subject</option>
        </select>

        <label>Material Description / Notes</label>
        <textarea id="adminMaterialDescription" rows="6" required
          placeholder="Enter study material content"></textarea>

        <button class="primary-btn" type="submit">
          ${material ? "Update Material" : "Upload Material"}
        </button>

        <button class="secondary-btn" type="button" id="cancelMaterialEdit">
          Cancel
        </button>
      </form>
    </div>
  `;

  updateSubjectDropdowns();

  if (material) {
    document.getElementById("adminMaterialTitle").value = material.title;
    document.getElementById("adminMaterialCategory").value = material.category;
    document.getElementById("adminMaterialDescription").value =
      material.description;
  }

  document
    .getElementById("adminMaterialForm")
    .addEventListener("submit", saveAdminMaterial);

  document
    .getElementById("cancelMaterialEdit")
    .addEventListener("click", () => {
      editingMaterialId = null;
      area.hidden = true;
      area.innerHTML = "";
    });
}

function saveAdminMaterial(event) {
  event.preventDefault();

  if (!requireAdmin()) return;

  const title = document.getElementById("adminMaterialTitle").value.trim();
  const category = document.getElementById("adminMaterialCategory").value;
  const description = document
    .getElementById("adminMaterialDescription")
    .value.trim();

  if (!title || !category || !description) {
    alert("Please fill in all material details.");
    return;
  }

  savedNotes = loadData("studentNotes", []);

  if (editingMaterialId !== null) {
    const material = savedNotes.find(
      (note) => String(note.id) === String(editingMaterialId),
    );

    if (!material) {
      alert("Material not found.");
      return;
    }

    material.title = title;
    material.category = category;
    material.description = description;
    material.updatedDate = new Date().toLocaleDateString();

    editingMaterialId = null;

    alert("Study material updated successfully!");
  } else {
    savedNotes.push({
      id: Date.now(),
      title,
      category,
      description,
      bookmarked: false,
      date: new Date().toLocaleDateString(),
      uploadedBy:
        JSON.parse(sessionStorage.getItem("loggedInAdmin") || "{}").name ||
        "Administrator",
    });

    alert("Study material uploaded successfully!");
  }

  saveNotes();
  updateAdminStats();
  updateSubjectDropdowns();
  displayAdminMaterials(false);
}

function displayAdminMaterialsList() {
  if (!requireAdmin()) return;

  const container = document.getElementById("adminMaterialsList");

  if (!container) return;

  savedNotes = loadData("studentNotes", []);

  if (savedNotes.length === 0) {
    container.innerHTML = "<p>No study materials uploaded yet.</p>";
    return;
  }

  container.innerHTML = savedNotes
    .map(
      (note) => `
    <div class="note-card">
      <h3>${escapeHTML(note.title)}</h3>

      <p><strong>Subject:</strong> ${escapeHTML(note.category)}</p>

      <p>${escapeHTML(note.description)}</p>

      <small>Uploaded: ${escapeHTML(note.date || "")}</small>

      <div class="card-actions">
        <button data-admin-material-edit="${note.id}">Edit</button>
        <button data-admin-material-delete="${note.id}">Delete</button>
      </div>
    </div>
  `,
    )
    .join("");
}

function editAdminMaterial(id) {
  if (!requireAdmin()) return;

  savedNotes = loadData("studentNotes", []);

  const material = savedNotes.find((note) => String(note.id) === String(id));

  if (!material) {
    alert("Material not found.");
    return;
  }

  editingMaterialId = id;
  displayAdminMaterials(true);
}

function deleteAdminMaterial(id) {
  if (!requireAdmin()) return;

  if (!confirm("Are you sure you want to delete this material?")) return;

  savedNotes = loadData("studentNotes", []);
  savedNotes = savedNotes.filter((note) => String(note.id) !== String(id));

  if (String(editingMaterialId) === String(id)) {
    editingMaterialId = null;
  }

  saveNotes();
  updateAdminStats();
  displayAdminMaterials(false);

  alert("Study material deleted successfully!");
}

// ============================================
// STUDENT NOTE PERMISSIONS
// ============================================

function updateNoteUploadPermission() {
  const noteForm = document.getElementById("noteForm");

  if (!noteForm) return;

  const formCard = noteForm.closest(".form-card");

  if (formCard) {
    // Students can view materials but cannot upload them.
    formCard.style.display = "none";
  }
}

// ============================================
// STUDENT PAGE NAVIGATION
// ============================================

function showPage(pageId, clickedLink) {
  if (!isStudent()) {
    alert("Please login as a student to access this page.");
    return;
  }

  document.querySelectorAll(".page").forEach((page) => {
    page.hidden = true;
  });

  const selectedPage = document.getElementById(pageId);

  if (!selectedPage || !selectedPage.classList.contains("page")) return;

  selectedPage.hidden = false;

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.classList.remove("active");
  });

  const activeLink =
    clickedLink || document.querySelector(`.nav-link[data-page="${pageId}"]`);

  if (activeLink) activeLink.classList.add("active");

  if (pageId === "bookmarks") displayBookmarks();
  if (pageId === "notes") displayNotes();
  if (pageId === "planner") displayTasks();
  if (pageId === "profile") displayProfile();
  if (pageId === "quiz") displayStudentQuizzes();
}

// ============================================
// STUDENT NOTES DISPLAY
// ============================================

function addNote(event) {
  event.preventDefault();

  if (!requireAdmin()) return;

  alert("Please use Admin Dashboard > Upload Study Material.");
}

function displayNotes() {
  const container = document.getElementById("notesContainer");

  if (!container) return;

  savedNotes = loadData("studentNotes", []);

  const searchInput = document.getElementById("globalSearch");
  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const filtered = savedNotes.filter((note) => {
    const title = String(note.title || "").toLowerCase();
    const description = String(note.description || "").toLowerCase();
    const category = String(note.category || "").toLowerCase();

    const matchesSearch =
      title.includes(search) ||
      description.includes(search) ||
      category.includes(search);

    const matchesCategory =
      selectedCategory === "All" || note.category === selectedCategory;

    const matchesBookmark = !showOnlyBookmarks || note.bookmarked;

    return matchesSearch && matchesCategory && matchesBookmark;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <p class="empty-message">
        No study materials found. Please check again later.
      </p>
    `;
  } else {
    container.innerHTML = filtered
      .map(
        (note) => `
      <div class="note-card">
        <h3>${escapeHTML(note.title)}</h3>

        <p><strong>Subject:</strong> ${escapeHTML(note.category)}</p>

        <p>${escapeHTML(note.description)}</p>

        <small>Uploaded: ${escapeHTML(note.date || "")}</small>

        <div class="card-actions">
          <button data-action="view-note" data-id="${note.id}">View</button>

          <button data-action="bookmark-note" data-id="${note.id}">
            ${note.bookmarked ? "★ Saved" : "☆ Bookmark"}
          </button>
        </div>
      </div>
    `,
      )
      .join("");
  }

  displayBookmarks();
  updateStats();
}

function viewNote(id) {
  if (!isStudent() && !isAdmin()) return;

  savedNotes = loadData("studentNotes", []);

  const note = savedNotes.find((item) => String(item.id) === String(id));

  if (!note) return;

  document.getElementById("modalTitle").textContent = note.title;

  document.getElementById("modalDescription").textContent =
    "Subject: " + note.category + "\n\n" + note.description;

  document.getElementById("notesModal").setAttribute("aria-hidden", "false");
}

function closeModal() {
  document.getElementById("notesModal").setAttribute("aria-hidden", "true");
}

function editNote(id) {
  if (!requireAdmin()) return;

  editAdminMaterial(id);
}

function cancelEdit() {
  if (!requireAdmin()) return;

  editingNoteId = null;

  document.getElementById("noteForm").reset();

  document.getElementById("noteFormHeading").textContent = "Add New Note";
  document.getElementById("noteSubmitButton").textContent = "Add Note";
  document.getElementById("cancelEditButton").hidden = true;
}

function deleteNote(id) {
  deleteAdminMaterial(id);
}

// ============================================
// BOOKMARKS
// ============================================

function toggleBookmark(id) {
  if (!isStudent()) return;

  savedNotes = loadData("studentNotes", []);

  const note = savedNotes.find((item) => String(item.id) === String(id));

  if (!note) return;

  if (!note.bookmarkedBy) note.bookmarkedBy = [];

  const student = loadData("loggedInStudent", null);

  if (!student) return;

  const studentId = String(student.id);

  if (note.bookmarkedBy.includes(studentId)) {
    note.bookmarkedBy = note.bookmarkedBy.filter((id) => id !== studentId);
  } else {
    note.bookmarkedBy.push(studentId);
  }

  note.bookmarked = note.bookmarkedBy.length > 0;

  saveNotes();
  displayNotes();
  displayBookmarks();
  updateStats();
}

function displayBookmarks() {
  const container = document.getElementById("bookmarkContainer");

  if (!container || !isStudent()) return;

  savedNotes = loadData("studentNotes", []);

  const student = loadData("loggedInStudent", null);

  if (!student) return;

  const bookmarks = savedNotes.filter((note) =>
    (note.bookmarkedBy || []).includes(String(student.id)),
  );

  if (bookmarks.length === 0) {
    container.innerHTML = "<p>You have no bookmarked notes yet.</p>";
    return;
  }

  container.innerHTML = bookmarks
    .map(
      (note) => `
    <div class="note-card">
      <h3>${escapeHTML(note.title)}</h3>
      <p><strong>Subject:</strong> ${escapeHTML(note.category)}</p>
      <p>${escapeHTML(note.description)}</p>

      <div class="card-actions">
        <button data-action="view-note" data-id="${note.id}">View</button>
        <button data-action="bookmark-note" data-id="${note.id}">Remove Bookmark</button>
      </div>
    </div>
  `,
    )
    .join("");
}

function filterCategory(category) {
  selectedCategory = category;
  showOnlyBookmarks = false;
  displayNotes();
}

function showBookmarks() {
  selectedCategory = "All";
  showOnlyBookmarks = true;
  displayNotes();
}

function showAllNotes() {
  selectedCategory = "All";
  showOnlyBookmarks = false;

  document.getElementById("categoryFilter").value = "All";
  document.getElementById("globalSearch").value = "";

  displayNotes();
}

// ============================================
// STUDY PLANNER
// ============================================

function addTask(event) {
  event.preventDefault();

  if (!isStudent()) return;

  const title = document.getElementById("taskTitle").value.trim();
  const date = document.getElementById("taskDate").value;
  const priority = document.getElementById("taskPriority").value;

  if (!title || !date) {
    alert("Please enter task name and date.");
    return;
  }

  savedTasks = loadData("studentTasks", []);

  const student = loadData("loggedInStudent", null);

  savedTasks.push({
    id: Date.now(),
    studentId: student.id,
    title,
    date,
    priority,
    completed: false,
  });

  saveTasks();

  document.getElementById("taskForm").reset();

  displayTasks();
  updateStats();

  alert("Study task added successfully!");
}

function displayTasks() {
  const container = document.getElementById("taskContainer");

  if (!container || !isStudent()) return;

  savedTasks = loadData("studentTasks", []);

  const student = loadData("loggedInStudent", null);

  const studentTasks = savedTasks.filter(
    (task) => String(task.studentId) === String(student.id),
  );

  if (studentTasks.length === 0) {
    container.innerHTML = "<p>No study tasks added yet.</p>";
    updateStats();
    return;
  }

  const sortedTasks = [...studentTasks].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  container.innerHTML = sortedTasks
    .map(
      (task) => `
    <div class="task-card ${task.completed ? "completed" : ""}">
      <h3>${escapeHTML(task.title)}</h3>

      <p><strong>Date:</strong> ${escapeHTML(task.date)}</p>
      <p><strong>Priority:</strong> ${escapeHTML(task.priority)}</p>
      <p><strong>Status:</strong> ${task.completed ? "Completed" : "Pending"}</p>

      <div class="card-actions">
        <button data-action="complete-task" data-id="${task.id}">
          ${task.completed ? "Undo" : "Complete"}
        </button>

        <button data-action="delete-task" data-id="${task.id}">
          Delete
        </button>
      </div>
    </div>
  `,
    )
    .join("");

  updateStats();
}

function completeTask(id) {
  if (!isStudent()) return;

  savedTasks = loadData("studentTasks", []);

  const task = savedTasks.find((item) => String(item.id) === String(id));

  const student = loadData("loggedInStudent", null);

  if (!task || String(task.studentId) !== String(student.id)) return;

  task.completed = !task.completed;

  saveTasks();
  displayTasks();
}

function deleteTask(id) {
  if (!isStudent()) return;

  if (!confirm("Delete this study task?")) return;

  const student = loadData("loggedInStudent", null);

  savedTasks = loadData("studentTasks", []);

  savedTasks = savedTasks.filter(
    (task) =>
      !(
        String(task.id) === String(id) &&
        String(task.studentId) === String(student.id)
      ),
  );

  saveTasks();
  displayTasks();
  updateStats();
}

// ============================================
// QUIZ MANAGEMENT - ADMIN
// ============================================

let draftQuizQuestions = [];

function displayAddQuizForm() {
  if (!requireAdmin()) return;

  const result = document.getElementById("adminResult");

  const quiz =
    editingQuizId !== null
      ? loadData("studentQuizzes", []).find(
          (item) => String(item.id) === String(editingQuizId),
        )
      : null;

  if (quiz && draftQuizQuestions.length === 0) {
    draftQuizQuestions = [...quiz.questions];
  }

  result.innerHTML = `
    <h2>${quiz ? "Edit Quiz" : "Create New Quiz"}</h2>

    <div class="form-card">
      <form id="adminQuizForm">

        <label>Quiz Name</label>
        <input id="adminQuizTitle" required maxlength="100"
          placeholder="Example: Java Basics Quiz" />

        <label>Subject</label>
        <select id="adminQuizSubject" required>
          <option value="">Select Subject</option>
        </select>

        <label>Quiz Description</label>
        <textarea id="adminQuizDescription" rows="3"
          placeholder="Enter quiz description"></textarea>

        <hr>

        <h3>Add Quiz Questions</h3>

        <label>Question</label>
        <textarea id="newQuizQuestion" required
          placeholder="Enter question"></textarea>

        <label>Option A</label>
        <input id="quizOptionA" required placeholder="Option A" />

        <label>Option B</label>
        <input id="quizOptionB" required placeholder="Option B" />

        <label>Option C</label>
        <input id="quizOptionC" required placeholder="Option C" />

        <label>Option D</label>
        <input id="quizOptionD" required placeholder="Option D" />

        <label>Correct Answer</label>
        <select id="quizCorrectAnswer" required>
          <option value="">Select Correct Answer</option>
          <option value="0">Option A</option>
          <option value="1">Option B</option>
          <option value="2">Option C</option>
          <option value="3">Option D</option>
        </select>

        <label>Marks for this question</label>
        <input id="quizQuestionMarks" type="number" min="1" value="1" required />

        <button type="button" class="secondary-btn" id="addQuizQuestion">
          + Add Question to Quiz
        </button>

        <div id="draftQuizQuestionList"></div>

        <hr>

        <button type="submit" class="primary-btn">
          ${quiz ? "Update Quiz" : "Save Quiz"}
        </button>

        <button type="button" class="secondary-btn" id="cancelQuizForm">
          Cancel
        </button>
      </form>
    </div>
  `;

  updateSubjectDropdowns();

  const subjectSelect = document.getElementById("adminQuizSubject");

  if (quiz) {
    document.getElementById("adminQuizTitle").value = quiz.title;
    subjectSelect.value = quiz.subject;
    document.getElementById("adminQuizDescription").value =
      quiz.description || "";
  }

  document
    .getElementById("addQuizQuestion")
    .addEventListener("click", addDraftQuizQuestion);

  document
    .getElementById("adminQuizForm")
    .addEventListener("submit", saveAdminQuiz);

  document.getElementById("cancelQuizForm").addEventListener("click", () => {
    editingQuizId = null;
    draftQuizQuestions = [];
    displayAdminQuizzes();
  });

  displayDraftQuizQuestions();
}

function addDraftQuizQuestion() {
  if (!requireAdmin()) return;

  const question = document.getElementById("newQuizQuestion").value.trim();

  const answers = [
    document.getElementById("quizOptionA").value.trim(),
    document.getElementById("quizOptionB").value.trim(),
    document.getElementById("quizOptionC").value.trim(),
    document.getElementById("quizOptionD").value.trim(),
  ];

  const correct = Number(document.getElementById("quizCorrectAnswer").value);
  const marks = Number(document.getElementById("quizQuestionMarks").value);

  if (
    !question ||
    answers.some((answer) => !answer) ||
    document.getElementById("quizCorrectAnswer").value === "" ||
    !Number.isInteger(marks) ||
    marks < 1
  ) {
    alert(
      "Please fill in the question, all four options, correct answer and valid marks.",
    );
    return;
  }

  draftQuizQuestions.push({
    id: Date.now(),
    question,
    answers,
    correct,
    marks,
  });

  document.getElementById("newQuizQuestion").value = "";
  document.getElementById("quizOptionA").value = "";
  document.getElementById("quizOptionB").value = "";
  document.getElementById("quizOptionC").value = "";
  document.getElementById("quizOptionD").value = "";
  document.getElementById("quizCorrectAnswer").value = "";
  document.getElementById("quizQuestionMarks").value = "1";

  displayDraftQuizQuestions();

  alert("Question added to quiz!");
}

function displayDraftQuizQuestions() {
  const container = document.getElementById("draftQuizQuestionList");

  if (!container) return;

  if (draftQuizQuestions.length === 0) {
    container.innerHTML = "<p>No questions added yet.</p>";
    return;
  }

  container.innerHTML = `
    <h3>Questions added: ${draftQuizQuestions.length}</h3>

    ${draftQuizQuestions
      .map(
        (question, index) => `
      <div class="note-card">
        <h4>${index + 1}. ${escapeHTML(question.question)}</h4>

        <p>A. ${escapeHTML(question.answers[0])}</p>
        <p>B. ${escapeHTML(question.answers[1])}</p>
        <p>C. ${escapeHTML(question.answers[2])}</p>
        <p>D. ${escapeHTML(question.answers[3])}</p>

        <p><strong>Marks:</strong> ${question.marks}</p>

        <button type="button" data-draft-question-delete="${question.id}">
          Remove Question
        </button>
      </div>
    `,
      )
      .join("")}
  `;
}

function removeDraftQuizQuestion(id) {
  if (!requireAdmin()) return;

  draftQuizQuestions = draftQuizQuestions.filter(
    (question) => String(question.id) !== String(id),
  );

  displayDraftQuizQuestions();
}

function saveAdminQuiz(event) {
  event.preventDefault();

  if (!requireAdmin()) return;

  const title = document.getElementById("adminQuizTitle").value.trim();
  const subject = document.getElementById("adminQuizSubject").value;
  const description = document
    .getElementById("adminQuizDescription")
    .value.trim();

  if (!title || !subject) {
    alert("Enter quiz name and subject.");
    return;
  }

  if (draftQuizQuestions.length === 0) {
    alert("Please add at least one question.");
    return;
  }

  savedQuizzes = loadData("studentQuizzes", []);

  if (editingQuizId !== null) {
    const quiz = savedQuizzes.find(
      (item) => String(item.id) === String(editingQuizId),
    );

    if (!quiz) {
      alert("Quiz not found.");
      return;
    }

    quiz.title = title;
    quiz.subject = subject;
    quiz.description = description;
    quiz.questions = [...draftQuizQuestions];
    quiz.updatedDate = new Date().toLocaleDateString();

    alert("Quiz updated successfully!");
  } else {
    savedQuizzes.push({
      id: Date.now(),
      title,
      subject,
      description,
      questions: [...draftQuizQuestions],
      date: new Date().toLocaleDateString(),
      createdBy:
        JSON.parse(sessionStorage.getItem("loggedInAdmin") || "{}").name ||
        "Administrator",
    });

    alert("Quiz created successfully!");
  }

  saveQuizzes();

  editingQuizId = null;
  draftQuizQuestions = [];

  updateAdminStats();
  displayAdminQuizzes();
}

// ============================================
// VIEW UPLOADED QUIZZES
// ============================================

function displayAdminQuizzes() {
  if (!requireAdmin()) return;

  savedQuizzes = loadData("studentQuizzes", []);

  const result = document.getElementById("adminResult");

  result.innerHTML = `
    <h2>Uploaded Quizzes</h2>

    <p>Total quizzes: ${savedQuizzes.length}</p>

    <button class="primary-btn" data-admin-action="add-quiz">
      + Add Quiz
    </button>

    <div class="card-grid">
      ${
        savedQuizzes
          .map(
            (quiz) => `
          <div class="note-card">
            <h3>${escapeHTML(quiz.title)}</h3>

            <p><strong>Subject:</strong> ${escapeHTML(quiz.subject)}</p>

            <p><strong>Questions:</strong> ${quiz.questions.length}</p>

            <p><strong>Total Marks:</strong> ${getQuizTotalMarks(quiz)}</p>

            <p>${escapeHTML(quiz.description || "")}</p>

            <div class="card-actions">
              <button data-quiz-edit="${quiz.id}">Edit</button>
              <button data-quiz-delete="${quiz.id}">Delete</button>
            </div>
          </div>
        `,
          )
          .join("") || "<p>No quizzes uploaded yet.</p>"
      }
    </div>
  `;
}

function getQuizTotalMarks(quiz) {
  return (quiz.questions || []).reduce(
    (total, question) => total + Number(question.marks || 1),
    0,
  );
}

function editAdminQuiz(id) {
  if (!requireAdmin()) return;

  const quiz = loadData("studentQuizzes", []).find(
    (item) => String(item.id) === String(id),
  );

  if (!quiz) return;

  editingQuizId = id;
  draftQuizQuestions = [...quiz.questions];

  displayAddQuizForm();
}

function deleteAdminQuiz(id) {
  if (!requireAdmin()) return;

  if (!confirm("Delete this quiz?")) return;

  savedQuizzes = loadData("studentQuizzes", []);

  savedQuizzes = savedQuizzes.filter((quiz) => String(quiz.id) !== String(id));

  saveQuizzes();

  updateAdminStats();
  displayAdminQuizzes();

  alert("Quiz deleted successfully.");
}

// ============================================
// STUDENT QUIZ CENTER
// ============================================

const quizQuestions = [
  {
    question: "Which language creates webpage structure?",
    answers: ["CSS", "HTML", "JavaScript", "Python"],
    correct: 1,
    marks: 1,
  },
  {
    question: "Which language styles webpages?",
    answers: ["HTML", "Java", "CSS", "C"],
    correct: 2,
    marks: 1,
  },
  {
    question: "Which keyword declares a variable in JavaScript?",
    answers: ["int", "let", "string", "float"],
    correct: 1,
    marks: 1,
  },
  {
    question: "Which data structure follows FIFO?",
    answers: ["Stack", "Queue", "Tree", "Graph"],
    correct: 1,
    marks: 1,
  },
  {
    question: "Which symbol is used for single-line JavaScript comments?",
    answers: ["//", "#", "<!--", "**"],
    correct: 0,
    marks: 1,
  },
];

let activeQuiz = null;
let currentQuestion = 0;
let quizPoints = 0;
let quizTotalMarks = 0;
let quizAnswered = false;
let quizStarted = false;
let currentQuizAnswers = [];

function displayStudentQuizzes() {
  if (!isStudent()) return;

  const quizPage = document.getElementById("quiz");

  if (!quizPage) return;

  let list = document.getElementById("availableQuizzes");

  if (!list) {
    list = document.createElement("div");
    list.id = "availableQuizzes";

    const quizCard = quizPage.querySelector(".quiz-card");

    if (quizCard) {
      quizPage.insertBefore(list, quizCard);
    } else {
      quizPage.appendChild(list);
    }
  }

  savedQuizzes = loadData("studentQuizzes", []);

  list.innerHTML = `
    <h2>Available Quizzes</h2>

    <div class="card-grid">
      <div class="note-card">
        <h3>General Programming Quiz</h3>
        <p>5 questions | 5 marks</p>
        <button class="primary-btn" data-start-quiz="built-in">
          Start Quiz
        </button>
      </div>

      ${
        savedQuizzes
          .map(
            (quiz) => `
          <div class="note-card">
            <h3>${escapeHTML(quiz.title)}</h3>
            <p><strong>Subject:</strong> ${escapeHTML(quiz.subject)}</p>
            <p>Questions: ${quiz.questions.length}</p>
            <p>Total Marks: ${getQuizTotalMarks(quiz)}</p>

            <button class="primary-btn" data-start-quiz="${quiz.id}">
              Start Quiz
            </button>
          </div>
        `,
          )
          .join("") ||
        "<p>No additional quizzes uploaded by administrators.</p>"
      }
    </div>
  `;

  resetQuizDisplay();
}

function resetQuizDisplay() {
  const question = document.getElementById("question");

  if (!question) return;

  question.textContent = "Choose a quiz above to start.";

  document.getElementById("answers").innerHTML = "";
  document.getElementById("quizFeedback").textContent = "";

  document.getElementById("startQuiz").hidden = true;
  document.getElementById("nextQuestion").hidden = true;
  document.getElementById("restartQuiz").hidden = true;
}

function startQuiz(quizId = "built-in") {
  if (!isStudent()) return;

  if (String(quizId) === "built-in") {
    activeQuiz = {
      id: "built-in",
      title: "General Programming Quiz",
      subject: "General",
      questions: quizQuestions,
    };
  } else {
    savedQuizzes = loadData("studentQuizzes", []);

    activeQuiz = savedQuizzes.find(
      (quiz) => String(quiz.id) === String(quizId),
    );

    if (!activeQuiz) {
      alert("Quiz not found.");
      return;
    }
  }

  currentQuestion = 0;
  quizPoints = 0;
  quizTotalMarks = getQuizTotalMarks(activeQuiz);
  quizAnswered = false;
  quizStarted = true;
  currentQuizAnswers = [];

  document.getElementById("question").scrollIntoView({
    behavior: "smooth",
    block: "center",
  });

  document.getElementById("startQuiz").hidden = true;
  document.getElementById("restartQuiz").hidden = true;

  showQuestion();
}

function showQuestion() {
  if (!activeQuiz || currentQuestion >= activeQuiz.questions.length) {
    finishQuiz();
    return;
  }

  const question = activeQuiz.questions[currentQuestion];

  document.getElementById("question").textContent =
    `${currentQuestion + 1}. ${question.question}`;

  document.getElementById("answers").innerHTML = question.answers
    .map(
      (answer, index) => `
      <button data-action="quiz-answer" data-index="${index}">
        ${escapeHTML(answer)}
      </button>
    `,
    )
    .join("");

  document.getElementById("quizFeedback").textContent = "";
  document.getElementById("nextQuestion").hidden = true;

  quizAnswered = false;
}

function checkAnswer(selectedAnswer) {
  if (!isStudent() || !quizStarted || quizAnswered || !activeQuiz) return;

  quizAnswered = true;

  const question = activeQuiz.questions[currentQuestion];

  document.querySelectorAll("#answers button").forEach((button) => {
    button.disabled = true;
  });

  const correct = selectedAnswer === Number(question.correct);

  const marks = Number(question.marks || 1);

  if (correct) {
    quizPoints += marks;
  }

  currentQuizAnswers.push({
    question: question.question,
    selectedAnswer,
    correctAnswer: Number(question.correct),
    correct,
    marksAwarded: correct ? marks : 0,
    totalMarks: marks,
  });

  const feedback = document.getElementById("quizFeedback");

  feedback.textContent = correct
    ? `Correct answer! You earned ${marks} mark(s).`
    : `Incorrect! Correct answer: ${question.answers[question.correct]}`;

  feedback.style.color = correct ? "#16a34a" : "#dc2626";

  document.getElementById("nextQuestion").hidden = false;
}

function nextQuestion() {
  if (!isStudent() || !quizStarted || !quizAnswered) return;

  currentQuestion++;
  showQuestion();
}

function finishQuiz() {
  if (!activeQuiz) return;

  quizStarted = false;

  const student = loadData("loggedInStudent", null);

  const percentage =
    quizTotalMarks > 0
      ? Number(((quizPoints / quizTotalMarks) * 100).toFixed(2))
      : 0;

  quizResults = loadData("studentQuizResults", []);

  const result = {
    id: Date.now(),
    studentId: student.id,
    studentName: student.name,
    studentEmail: student.email,
    quizId: activeQuiz.id,
    quizTitle: activeQuiz.title,
    subject: activeQuiz.subject,
    marksObtained: quizPoints,
    totalMarks: quizTotalMarks,
    percentage,
    answers: currentQuizAnswers,
    date: new Date().toLocaleString(),
  };

  quizResults.push(result);
  saveQuizResults();

  document.getElementById("question").textContent = "🎉 Quiz Completed!";

  document.getElementById("answers").innerHTML = "";

  document.getElementById("quizFeedback").textContent =
    `Your score: ${quizPoints} / ${quizTotalMarks} | Percentage: ${percentage}%`;

  document.getElementById("nextQuestion").hidden = true;
  document.getElementById("restartQuiz").hidden = false;

  localStorage.setItem("lastQuizScore", `${quizPoints}/${quizTotalMarks}`);

  updateStats();

  activeQuiz = null;
}

// ============================================
// ADMIN QUIZ RESULTS
// ============================================

function displayQuizResults() {
  if (!requireAdmin()) return;

  quizResults = loadData("studentQuizResults", []);

  const result = document.getElementById("adminResult");

  result.innerHTML = `
    <h2>Student Quiz Results</h2>

    <p>Total quiz attempts: ${quizResults.length}</p>

    <table>
      <thead>
        <tr>
          <th>Student Name</th>
          <th>Email</th>
          <th>Quiz Name</th>
          <th>Marks Obtained</th>
          <th>Total Marks</th>
          <th>Percentage</th>
          <th>Date</th>
        </tr>
      </thead>

      <tbody>
        ${
          quizResults
            .map(
              (item) => `
            <tr>
              <td>${escapeHTML(item.studentName)}</td>
              <td>${escapeHTML(item.studentEmail)}</td>
              <td>${escapeHTML(item.quizTitle)}</td>
              <td>${item.marksObtained}</td>
              <td>${item.totalMarks}</td>
              <td>${item.percentage}%</td>
              <td>${escapeHTML(item.date)}</td>
            </tr>
          `,
            )
            .join("") ||
          "<tr><td colspan='7'>No students have attempted quizzes yet.</td></tr>"
        }
      </tbody>
    </table>
  `;
}

// ============================================
// ADMIN REPORTS
// ============================================

function displayAdminReports() {
  if (!requireAdmin()) return;

  users = loadData("studentUsers", []);
  savedNotes = loadData("studentNotes", []);
  savedTasks = loadData("studentTasks", []);
  savedQuizzes = loadData("studentQuizzes", []);
  quizResults = loadData("studentQuizResults", []);

  const completed = savedTasks.filter((task) => task.completed).length;

  const average = quizResults.length
    ? (
        quizResults.reduce((total, item) => total + item.percentage, 0) /
        quizResults.length
      ).toFixed(2)
    : 0;

  document.getElementById("adminResult").innerHTML = `
    <h2>Website Reports</h2>

    <p><strong>Total Students:</strong> ${users.length}</p>
    <p><strong>Total Study Materials:</strong> ${savedNotes.length}</p>
    <p><strong>Total Subjects:</strong> ${getAllSubjects().length}</p>
    <p><strong>Total Tasks:</strong> ${savedTasks.length}</p>
    <p><strong>Completed Tasks:</strong> ${completed}</p>
    <p><strong>Pending Tasks:</strong> ${savedTasks.length - completed}</p>
    <p><strong>Total Admin Quizzes:</strong> ${savedQuizzes.length}</p>
    <p><strong>Total Quiz Attempts:</strong> ${quizResults.length}</p>
    <p><strong>Average Quiz Percentage:</strong> ${average}%</p>
  `;
}

// ============================================
// STUDENT PROFILE
// ============================================

function saveProfile(event) {
  event.preventDefault();

  if (!isStudent()) return;

  const name = document.getElementById("studentName").value.trim();
  const course = document.getElementById("studentCourse").value.trim();
  const year = document.getElementById("studentYear").value;

  if (!name || !course || !year) {
    alert("Please fill in all profile details.");
    return;
  }

  savedProfile = { name, course, year };

  localStorage.setItem("studentProfile", JSON.stringify(savedProfile));

  const student = loadData("loggedInStudent", null);

  if (student) {
    student.name = name;

    localStorage.setItem("loggedInStudent", JSON.stringify(student));

    users = loadData("studentUsers", []);

    const userIndex = users.findIndex(
      (user) => String(user.id) === String(student.id),
    );

    if (userIndex !== -1) {
      users[userIndex].name = name;
      saveUsers();
    }
  }

  document.getElementById("welcomeName").textContent = name;

  displayProfile();

  alert("Profile saved successfully!");
}

function displayProfile() {
  if (!isStudent()) return;

  const student = loadData("loggedInStudent", null);

  if (!student) return;

  document.getElementById("studentName").value =
    savedProfile.name || student.name || "";

  document.getElementById("studentCourse").value = savedProfile.course || "";

  document.getElementById("studentYear").value = savedProfile.year || "";

  document.getElementById("profileDisplay").innerHTML = `
    <h3>Profile Details</h3>

    <p><strong>Name:</strong> ${escapeHTML(savedProfile.name || student.name)}</p>
    <p><strong>Email:</strong> ${escapeHTML(student.email)}</p>
    <p><strong>Course:</strong> ${escapeHTML(savedProfile.course || "Not added")}</p>
    <p><strong>Year:</strong> ${escapeHTML(savedProfile.year || "Not added")}</p>
  `;
}

// ============================================
// DASHBOARD STATISTICS
// ============================================

function updateStats() {
  if (!isStudent()) return;

  savedNotes = loadData("studentNotes", []);
  savedTasks = loadData("studentTasks", []);

  const student = loadData("loggedInStudent", null);

  const studentBookmarks = savedNotes.filter((note) =>
    (note.bookmarkedBy || []).includes(String(student.id)),
  );

  const studentTasks = savedTasks.filter(
    (task) => String(task.studentId) === String(student.id),
  );

  document.getElementById("totalNotes").textContent = savedNotes.length;
  document.getElementById("totalBookmarks").textContent =
    studentBookmarks.length;

  document.getElementById("completedTasks").textContent = studentTasks.filter(
    (task) => task.completed,
  ).length;

  quizResults = loadData("studentQuizResults", []);

  const studentResults = quizResults.filter(
    (result) => String(result.studentId) === String(student.id),
  );

  const latestResult = studentResults[studentResults.length - 1];

  document.getElementById("quizScore").textContent = latestResult
    ? `${latestResult.marksObtained}/${latestResult.totalMarks}`
    : "0";
}

// ============================================
// DARK MODE
// ============================================

function applyDarkMode() {
  document.body.classList.toggle("dark-mode", darkMode);

  const themeButton = document.getElementById("themeButton");

  if (themeButton) {
    themeButton.textContent = darkMode ? "☀️ Light Mode" : "🌙 Dark Mode";
  }
}

function toggleDarkMode() {
  darkMode = !darkMode;

  localStorage.setItem("darkMode", String(darkMode));

  applyDarkMode();
}

// ============================================
// ALL CLICK OPERATIONS
// ============================================

document.addEventListener("click", function (event) {
  const target = event.target;

  const editMaterialButton = target.closest("[data-admin-material-edit]");

  if (editMaterialButton) {
    editAdminMaterial(editMaterialButton.dataset.adminMaterialEdit);
    return;
  }

  const deleteMaterialButton = target.closest("[data-admin-material-delete]");

  if (deleteMaterialButton) {
    deleteAdminMaterial(deleteMaterialButton.dataset.adminMaterialDelete);
    return;
  }

  const editSubjectButton = target.closest("[data-subject-edit]");

  if (editSubjectButton) {
    editSubject(editSubjectButton.dataset.subjectEdit);
    return;
  }

  const deleteSubjectButton = target.closest("[data-subject-delete]");

  if (deleteSubjectButton) {
    deleteSubject(deleteSubjectButton.dataset.subjectDelete);
    return;
  }

  const deleteDraftButton = target.closest("[data-draft-question-delete]");

  if (deleteDraftButton) {
    removeDraftQuizQuestion(deleteDraftButton.dataset.draftQuestionDelete);
    return;
  }

  const editQuizButton = target.closest("[data-quiz-edit]");

  if (editQuizButton) {
    editAdminQuiz(editQuizButton.dataset.quizEdit);
    return;
  }

  const deleteQuizButton = target.closest("[data-quiz-delete]");

  if (deleteQuizButton) {
    deleteAdminQuiz(deleteQuizButton.dataset.quizDelete);
    return;
  }

  const startQuizButton = target.closest("[data-start-quiz]");

  if (startQuizButton) {
    startQuiz(startQuizButton.dataset.startQuiz);
    return;
  }

  const pageButton = target.closest("[data-page]");

  if (pageButton) {
    showPage(pageButton.dataset.page, pageButton);
    return;
  }

  if (target.closest("#loginTab")) {
    showLogin();
    return;
  }

  if (target.closest("#registerTab")) {
    showRegister();
    return;
  }

  if (target.closest("#adminEntryButton")) {
    showAdminLogin();
    return;
  }

  if (target.closest("#backToStudentLogin")) {
    document.getElementById("adminLoginSection").hidden = true;
    document.getElementById("loginPage").hidden = false;
    showLogin();
    return;
  }

  if (target.closest("#showAdminRegister")) {
    showAdminRegister();
    return;
  }

  if (target.closest("#backToAdminLogin")) {
    backToAdminLogin();
    return;
  }

  const passwordButton = target.closest("[data-password]");

  if (passwordButton) {
    const input = document.getElementById(passwordButton.dataset.password);

    if (input) {
      input.type = input.type === "password" ? "text" : "password";
      passwordButton.textContent = input.type === "password" ? "Show" : "Hide";
    }

    return;
  }

  if (target.closest("#adminLogoutButton")) {
    adminLogout();
    return;
  }

  if (target.closest("#logoutButton")) {
    logout();
    return;
  }

  if (target.closest("#themeButton")) {
    toggleDarkMode();
    return;
  }

  const adminButton = target.closest("[data-admin-action]");

  if (adminButton) {
    adminTask(adminButton.dataset.adminAction);
    return;
  }

  const actionButton = target.closest("[data-action]");

  if (actionButton) {
    const action = actionButton.dataset.action;
    const id = actionButton.dataset.id;

    if (action === "view-note") viewNote(id);
    if (action === "edit-note") editNote(id);
    if (action === "delete-note") deleteNote(id);
    if (action === "bookmark-note") toggleBookmark(id);
    if (action === "complete-task") completeTask(id);
    if (action === "delete-task") deleteTask(id);
    if (action === "quiz-answer")
      checkAnswer(Number(actionButton.dataset.index));

    return;
  }

  if (target.closest("#showAllNotesButton")) {
    showAllNotes();
    return;
  }

  if (target.closest("#showBookmarkedButton")) {
    showBookmarks();
    return;
  }

  if (target.closest("#cancelEditButton")) {
    cancelEdit();
    return;
  }

  if (target.closest("#startQuiz")) {
    startQuiz("built-in");
    return;
  }

  if (target.closest("#nextQuestion")) {
    nextQuestion();
    return;
  }

  if (target.closest("#restartQuiz")) {
    displayStudentQuizzes();
    return;
  }

  if (target.closest("#closeModalButton")) {
    closeModal();
  }
});

// ============================================
// FORM SUBMISSIONS AND INPUT EVENTS
// ============================================

document.addEventListener("DOMContentLoaded", function () {
  // STUDENT FORMS

  document.getElementById("loginForm").addEventListener("submit", loginStudent);

  document
    .getElementById("registerForm")
    .addEventListener("submit", registerStudent);

  // ADMIN FORMS

  document
    .getElementById("adminLoginForm")
    .addEventListener("submit", adminLogin);

  document
    .getElementById("adminRegisterForm")
    .addEventListener("submit", registerAdmin);

  // STUDENT FORMS

  document.getElementById("noteForm").addEventListener("submit", addNote);

  document.getElementById("taskForm").addEventListener("submit", addTask);

  document
    .getElementById("profileForm")
    .addEventListener("submit", saveProfile);

  // SHOW PASSWORD

  document
    .getElementById("showPassword")
    .addEventListener("change", togglePassword);

  // SEARCH NOTES

  document
    .getElementById("globalSearch")
    .addEventListener("input", displayNotes);

  // SUBJECT FILTERING

  document
    .getElementById("categoryFilter")
    .addEventListener("change", function () {
      selectedCategory = this.value;
      showOnlyBookmarks = false;
      displayNotes();
    });

  // CLOSE MODAL

  document
    .getElementById("notesModal")
    .addEventListener("click", function (event) {
      if (event.target === this) closeModal();
    });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeModal();
  });

  // RESTORE DARK MODE

  applyDarkMode();

  updateSubjectDropdowns();

  // RESTORE LOGIN SESSION

  const student = loadData("loggedInStudent", null);

  if (isAdmin()) {
    document.getElementById("loginPage").hidden = true;
    document.querySelector(".app-container").hidden = true;
    document.getElementById("adminLoginSection").hidden = true;
    document.getElementById("adminDashboardSection").hidden = false;

    updateAdminStats();
  } else if (student) {
    openWebsite(student);
  } else {
    document.getElementById("loginPage").hidden = false;
    document.getElementById("adminLoginSection").hidden = true;
    document.getElementById("adminDashboardSection").hidden = true;
    document.querySelector(".app-container").hidden = true;
  }

  closeModal();
});
