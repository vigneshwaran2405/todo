const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  username:    { type: String, required: true },
  email:       { type: String, required: true, unique: true },
  password:    { type: String, required: true },
  bio:         { type: String, default: "" },
  avatarColor: { type: String, default: "#6366f1" },
  prefs: {
    emailNotifications: { type: Boolean, default: true },
    alarmSound:         { type: Boolean, default: true },
    weekStartMonday:    { type: Boolean, default: false },
    defaultPriority:    { type: String, default: "Medium" },
    defaultCategory:    { type: String, default: "Work" },
    compactView:        { type: Boolean, default: false },
    showCompletedTasks: { type: Boolean, default: true },
    language:           { type: String, default: "English" },
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("User", UserSchema);