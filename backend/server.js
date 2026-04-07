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

const allowedOrigins = (
  process.env.CLIENT_URLS ||
  "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
};

app.use(cors(corsOptions))
app.use(express.json())

connectDB();

app.use("/api/auth", authRoutes);
app.use("/api/todo", todoRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
