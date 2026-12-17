require("dotenv").config();

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 24) {
  console.error("Set JWT_SECRET in your .env file (at least 24 characters).");
  process.exit(1);
}

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const GOALS_FILE = path.join(DATA_DIR, "goals.json");

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return [];
  }
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many login attempts. Try again after 15 minutes." }
});

function createToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
  );
}

function setAuthCookie(res, token) {
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 1000
  });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const bearerToken = header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = req.cookies.token || bearerToken;

  if (!token) {
    return res.status(401).json({ message: "Please log in first." });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: "Password must contain at least 8 characters." });
    }

    const users = readJson(USERS_FILE);
    const normalizedEmail = String(email).trim().toLowerCase();

    if (users.some(user => user.email === normalizedEmail)) {
      return res.status(409).json({ message: "This email is already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = {
      id: Date.now().toString(),
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash
    };

    users.push(user);
    writeJson(USERS_FILE, users);

    const token = createToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      message: "Registration successful.",
      user: { id: user.id, name: user.name, email: user.email },
      token
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error." });
  }
});

app.post("/api/auth/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = readJson(USERS_FILE);
    const user = users.find(item => item.email === normalizedEmail);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }

    const token = createToken(user);
    setAuthCookie(res, token);

    return res.json({
      message: "Login successful.",
      user: { id: user.id, name: user.name, email: user.email },
      token
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict"
  });
  res.json({ message: "Logged out successfully." });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  const users = readJson(USERS_FILE);
  const user = users.find(item => item.id === req.user.sub);
  if (!user) return res.status(404).json({ message: "User not found." });

  res.json({ user: { id: user.id, name: user.name, email: user.email } });
});

// Each user can access only their own goals.
app.get("/api/goals", requireAuth, (req, res) => {
  const goals = readJson(GOALS_FILE).filter(goal => goal.userId === req.user.sub);
  res.json({ goals });
});

app.post("/api/goals", requireAuth, (req, res) => {
  const title = String(req.body.title || "").trim();
  if (!title) return res.status(400).json({ message: "Goal title is required." });

  const goals = readJson(GOALS_FILE);
  const goal = {
    id: Date.now().toString(),
    userId: req.user.sub,
    title,
    completed: false
  };
  goals.push(goal);
  writeJson(GOALS_FILE, goals);
  res.status(201).json({ message: "Goal added.", goal });
});

app.patch("/api/goals/:id", requireAuth, (req, res) => {
  const goals = readJson(GOALS_FILE);
  const goal = goals.find(item => item.id === req.params.id && item.userId === req.user.sub);
  if (!goal) return res.status(404).json({ message: "Goal not found." });

  goal.completed = Boolean(req.body.completed);
  writeJson(GOALS_FILE, goals);
  res.json({ message: "Goal updated.", goal });
});

app.delete("/api/goals/:id", requireAuth, (req, res) => {
  const goals = readJson(GOALS_FILE);
  const index = goals.findIndex(item => item.id === req.params.id && item.userId === req.user.sub);
  if (index === -1) return res.status(404).json({ message: "Goal not found." });

  goals.splice(index, 1);
  writeJson(GOALS_FILE, goals);
  res.json({ message: "Goal deleted." });
});

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
