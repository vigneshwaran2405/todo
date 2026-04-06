const express  = require("express");
const router   = express.Router();
const Todo     = require("../models/Todo");
const ErrorLog = require("../models/ErrorLog");
const axios    = require("axios");

const OIP_URL = "http://localhost:5001/api/errors";

// Helper: fire-and-forget log to OIP
const sendToOIP = (user, component, errorType, message) => {
  axios.post(OIP_URL, { user, component, errorType, message, time: new Date() })
    .catch(() => {}); // silent if OIP is down
};

// ─── Add Todo ───────────────────────────────────────────────────────────────
router.post("/addTodo", async (req, res) => {
  const { userId, date, time, program, emoji, alarm, priority, category, note } = req.body;
  try {
    // ✦ Validation — log missing fields to OIP
    if (!userId || !date || !time || !program) {
      sendToOIP(userId || "unknown", "AddTask", "validation_error",
        `Task submission missing fields: ${!date?"date ":""}${!time?"time ":""}${!program?"program":""}`);
      return res.status(400).json({ message: "Missing required fields" });
    }

    const newTodo = new Todo({ userId, date, time, program, emoji, alarm, priority, category, note });
    await newTodo.save();

    // ✦ Log task_added event to OIP
    sendToOIP(userId, "TaskFlow", "task_added", `Task added: "${program}"`);

    res.json({ success: true, todo: newTodo });
  } catch (err) {
    console.log(err);
    sendToOIP(userId || "unknown", "AddTask", "error", err.message);
    await ErrorLog.create({ userId, type: "server", message: err.message }).catch(() => {});
    res.status(500).json({ message: "Error adding task" });
  }
});

// ─── Get todos ──────────────────────────────────────────────────────────────
router.get("/todos/:userId", async (req, res) => {
  try {
    const todos = await Todo.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(todos);
  } catch (err) {
    res.status(500).json({ message: "Error fetching todos" });
  }
});

// ─── Update todo ─────────────────────────────────────────────────────────────
router.put("/updateTodo/:id", async (req, res) => {
  try {
    const updated = await Todo.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!updated) return res.status(404).json({ message: "Todo not found" });

    // ✦ Log completion to OIP
    if (req.body.completed === true) {
      sendToOIP("system", "TaskFlow", "info", `Task completed: "${updated.program}"`);
    }
    res.json({ success: true, todo: updated });
  } catch (err) {
    res.status(500).json({ message: "Error updating task" });
  }
});

// ─── Delete todo ──────────────────────────────────────────────────────────────
router.delete("/deleteTodo/:id", async (req, res) => {
  try {
    const deleted = await Todo.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Todo not found" });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Error deleting task" });
  }
});

// ─── Delete all todos for user ────────────────────────────────────────────────
router.delete("/deleteAll/:userId", async (req, res) => {
  try {
    await Todo.deleteMany({ userId: req.params.userId });
    sendToOIP(req.params.userId, "TaskFlow", "warning", "All tasks deleted by user");
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: "Error deleting tasks" });
  }
});

module.exports = router;