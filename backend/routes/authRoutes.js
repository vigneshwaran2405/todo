const express = require("express");
const router  = express.Router();
const User    = require("../models/User");
const bcrypt  = require("bcryptjs");
const axios   = require("axios");

const OIP_URL = "http://localhost:5001/api/errors";

const sendToOIP = (user, component, errorType, message) => {
  axios.post(OIP_URL, { user, component, errorType, message, time: new Date() })
    .catch(() => {});
};

// ─── Signup ──────────────────────────────────────────────────────────────────
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      sendToOIP(email || "unknown", "Signup", "validation_error", "Signup attempted with missing fields");
      return res.json({ success: false, message: "All fields required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      sendToOIP(email, "Signup", "warning", `Signup attempt with already-registered email: ${email}`);
      return res.json({ success: false, message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();

    sendToOIP(email, "Signup", "info", `New user registered: ${username} (${email})`);
    res.json({ success: true, message: "Signup successful" });
  } catch (err) {
    console.log(err);
    sendToOIP("unknown", "Signup", "error", err.message);
    res.status(500).json({ message: "Signup error" });
  }
});

// ─── Login ───────────────────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      sendToOIP(email || "unknown", "Login", "validation_error", "Login attempted with empty credentials");
      return res.json({ success: false, message: "Email and password required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      sendToOIP(email, "Login", "warning", `Login failed — user not found: ${email}`);
      return res.json({ success: false, message: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      sendToOIP(email, "Login", "warning", `Login failed — wrong password for: ${email}`);
      return res.json({ success: false, message: "Invalid email or password" });
    }

    sendToOIP(email, "Login", "login", `Successful login: ${email}`);
    res.json({ success: true, user });
  } catch (err) {
    console.log(err);
    sendToOIP("unknown", "Login", "error", err.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// ─── Update profile ──────────────────────────────────────────────────────────
router.put("/updateProfile/:id", async (req, res) => {
  try {
    const { username, email, bio, avatarColor } = req.body;
    const updated = await User.findByIdAndUpdate(req.params.id, { $set: { username, email, bio, avatarColor } }, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: "Update error" });
  }
});

// ─── Change password ─────────────────────────────────────────────────────────
router.put("/changePassword/:id", async (req, res) => {
  try {
    const { currentPass, newPass } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const valid = await bcrypt.compare(currentPass, user.password);
    if (!valid) {
      sendToOIP(user.email, "Settings", "warning", "Password change failed — wrong current password");
      return res.status(400).json({ success: false, message: "Current password is incorrect" });
    }
    user.password = await bcrypt.hash(newPass, 10);
    await user.save();
    sendToOIP(user.email, "Settings", "info", "Password changed successfully");
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;