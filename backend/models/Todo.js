const mongoose = require("mongoose");

const TodoSchema = new mongoose.Schema({
  userId:    { type: String, required: true },
  date:      { type: String, required: true },
  time:      { type: String, required: true },
  program:   { type: String, required: true },
  emoji:     { type: String, default: "" },
  alarm:     { type: Boolean, default: false },
  completed: { type: Boolean, default: false },
  priority:  { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
  category:  { type: String, enum: ["Work", "Personal", "Health", "Study", "Other"], default: "Work" },
  note:      { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Todo", TodoSchema);