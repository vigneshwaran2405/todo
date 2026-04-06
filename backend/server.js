const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
const bcrypt = require("bcryptjs")
const connectDB = require("./config/db")
const User = require("./models/User")
const Todo = require("./models/Todo")
const ErrorLog = require("./models/ErrorLog")
const authRoutes = require("./routes/todoRoutes_v2")
const todoRoutes = require("./routes/todoRoutes")
const axios = require("axios");
const app = express()

app.use(cors())
app.use(express.json())

connectDB();

app.use("/api/auth", authRoutes);
app.use("/api/todo", todoRoutes);

app.listen(5000, () => {
  console.log("Server running on port 5000");
});