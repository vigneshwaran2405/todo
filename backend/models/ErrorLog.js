const mongoose = require("mongoose");

const ErrorSchema = new mongoose.Schema({
  userId: String, // ID of the user who faced the error
  type: String,   // Type of error (validation, server, etc.)
  message: String,
  time: { type: Date, default: Date.now }
});

module.exports = mongoose.model("ErrorLog", ErrorSchema);