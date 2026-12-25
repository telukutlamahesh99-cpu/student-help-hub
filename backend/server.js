// ==========================================
// STUDENT HELP HUB - BACKEND SERVER
// STUDENT REGISTRATION AND LOGIN
// ==========================================

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");

const db = require("./database");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing. Add it to your .env file.");
}

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ==========================================
// AUTHENTICATION MIDDLEWARE
// ==========================================

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Please log in first.",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired login session.",
    });
  }
}

// Admin-only protection for future admin APIs
function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin permission required.",
    });
  }

  next();
}

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.send("Student Help Hub Backend is Running!");
});

// ==========================================
// DATABASE HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  try {
    db.prepare("SELECT 1").get();

    res.json({
      success: true,
      message: "Backend and database connected!",
      database: "Connected",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// ==========================================
// STUDENT REGISTRATION
// ==========================================

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, username and password are required.",
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name.",
      });
    }

    if (username.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Username must contain at least 3 characters.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    const cleanName = name.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email ? email.trim().toLowerCase() : null;

    // Public registration can only create student accounts.
    const existingUser = db
      .prepare(
        `
            SELECT id FROM users
            WHERE username = ?
               OR (? IS NOT NULL AND email = ?)
        `,
      )
      .get(cleanUsername, cleanEmail, cleanEmail);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Username or email already exists.",
      });
    }

    // Hash the password before saving.
    const passwordHash = await bcrypt.hash(password, 12);

    const result = db
      .prepare(
        `
            INSERT INTO users
            (name, username, email, password_hash, role)
            VALUES (?, ?, ?, ?, 'student')
        `,
      )
      .run(cleanName, cleanUsername, cleanEmail, passwordHash);

    res.status(201).json({
      success: true,
      message: "Student registered successfully!",
      studentId: Number(result.lastInsertRowid),
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
});

// ==========================================
// ADMIN REGISTRATION
// ==========================================

app.post("/api/auth/admin-register", async (req, res) => {
  try {
    const { name, username, email, password, registrationCode } = req.body;

    const adminCode = process.env.ADMIN_REGISTRATION_CODE;
    console.log("Admin code loaded:", JSON.stringify(adminCode));
    console.log("Entered code:", JSON.stringify(registrationCode));

    if (!adminCode) {
      return res.status(500).json({
        success: false,
        message: "Admin registration is not configured.",
      });
    }

    if (!name || !username || !password || !registrationCode) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required details.",
      });
    }

    if (registrationCode !== adminCode) {
      return res.status(403).json({
        success: false,
        message: "Invalid admin registration code.",
      });
    }

    if (name.trim().length < 2 || username.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name and username.",
      });
    }

    if (password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Admin password must contain at least 12 characters.",
      });
    }

    const cleanName = name.trim();
    const cleanUsername = username.trim();
    const cleanEmail = email ? email.trim().toLowerCase() : null;

    const existingAdmin = db
      .prepare(
        `
            SELECT id FROM users
            WHERE username = ?
               OR (? IS NOT NULL AND email = ?)
        `,
      )
      .get(cleanUsername, cleanEmail, cleanEmail);

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: "Username or email already exists.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = db
      .prepare(
        `
            INSERT INTO users
            (name, username, email, password_hash, role)
            VALUES (?, ?, ?, ?, 'admin')
        `,
      )
      .run(cleanName, cleanUsername, cleanEmail, passwordHash);

    res.status(201).json({
      success: true,
      message: "Admin registered successfully!",
      adminId: Number(result.lastInsertRowid),
    });
  } catch (error) {
    console.error("Admin registration error:", error.message);

    res.status(500).json({
      success: false,
      message: "Admin registration failed.",
    });
  }
});

// ==========================================
// ADMIN-ONLY STUDENT LIST
// ==========================================

app.get("/api/admin/students", authenticateToken, requireAdmin, (req, res) => {
  try {
    const students = db
      .prepare(
        `
                SELECT id, name, username, email, created_at
                FROM users
                WHERE role = 'student'
                ORDER BY created_at DESC
            `,
      )
      .all();

    res.json({
      success: true,
      students: students,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch students.",
    });
  }
});

// ==========================================
// STUDENT / ADMIN LOGIN
// ==========================================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password are required.",
      });
    }

    const account = db
      .prepare(
        `
            SELECT * FROM users
            WHERE username = ? OR email = ?
        `,
      )
      .get(username.trim(), username.trim().toLowerCase());

    if (!account) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      account.password_hash,
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password.",
      });
    }

    const token = jwt.sign(
      {
        id: account.id,
        username: account.username,
        role: account.role,
      },
      JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.json({
      success: true,
      message: "Login successful!",
      token: token,
      user: {
        id: account.id,
        name: account.name,
        username: account.username,
        email: account.email,
        role: account.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
});

// ==========================================
// GET LOGGED-IN USER PROFILE
// ==========================================

app.get("/api/auth/me", authenticateToken, (req, res) => {
  try {
    const user = db
      .prepare(
        `
            SELECT id, name, username, email, role, created_at
            FROM users
            WHERE id = ?
        `,
      )
      .get(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found.",
      });
    }

    res.json({
      success: true,
      user: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to load profile.",
    });
  }
});

// ==========================================
// GET SUBJECTS
// ==========================================

app.get("/api/subjects", (req, res) => {
  try {
    const subjects = db
      .prepare(
        `
            SELECT * FROM subjects ORDER BY name
        `,
      )
      .all();

    res.json({
      success: true,
      subjects: subjects,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch subjects.",
    });
  }
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log("----------------------------------");
  console.log("Student Help Hub Backend Started!");
  console.log(`Server: http://localhost:${PORT}`);
  console.log("Student registration API: Ready");
  console.log("Student login API: Ready");
  console.log("Authentication: Ready");
  console.log("----------------------------------");
});
