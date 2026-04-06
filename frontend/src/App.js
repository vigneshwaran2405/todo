import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useEffect, useState } from "react";
import socket from "./socket";
import logError from "./utils/errorLogger";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";

function App() {
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("taskflow_dark") === "true"
  );
  const [sidebarOpen, setSidebarOpen] = useState(
    () => localStorage.getItem("taskflow_sidebar") !== "false"
  );

  useEffect(() => {
    localStorage.setItem("taskflow_dark", darkMode);
    document.body.style.background = darkMode ? "#0f172a" : "#f1f5f9";
    document.body.style.margin = "0";
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem("taskflow_sidebar", sidebarOpen);
  }, [sidebarOpen]);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) socket.emit("user-connected", user.email);
  }, []);

  useEffect(() => {
  window.onerror = (message, source, lineno, colno, error) => {
    if (error && error.message && !error.message.includes("task_added")) {
      logError(error, "Global", "error", error.message);
    }
  };
}, []);

  const shared = { darkMode, setDarkMode, sidebarOpen, setSidebarOpen };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"          element={<Login />} />
        <Route path="/signup"    element={<Signup />} />
        <Route path="/dashboard" element={<Dashboard  {...shared} />} />
        <Route path="/tasks"     element={<Tasks      {...shared} />} />
        <Route path="/analytics" element={<Analytics  {...shared} />} />
        <Route path="/settings"  element={<Settings   {...shared} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;