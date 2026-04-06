const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// Signup
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.json({ success: false, message: "Email already exists" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ username, email, password: hashedPassword });
    await user.save();
    res.json({ success: true, message: "Signup successful" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Signup error" });
  }
});

// Login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.json({ success: false, message: "Invalid email or password" });
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) return res.json({ success: false, message: "Invalid email or password" });
    res.json({ success: true, user });
  } catch (err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

// Update Profile
router.put("/updateProfile/:id", async (req, res) => {
  try {
    const { username, email, bio, avatarColor } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { username, email, bio, avatarColor } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user: updated });
  } catch (err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Update error" });
  }
});

// Change Password
router.put("/changePassword/:id", async (req, res) => {
  try {
    const { currentPass, newPass } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const valid = await bcrypt.compare(currentPass, user.password);
    if (!valid) return res.status(400).json({ success: false, message: "Current password is incorrect" });
    const hashed = await bcrypt.hash(newPass, 10);
    user.password = hashed;
    await user.save();
    res.json({ success: true, message: "Password changed" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

module.exports = router;