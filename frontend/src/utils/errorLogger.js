import axios from "axios";
import { OIP_API_BASE_URL } from "../config";

/**
 * Send an event/error to the OIP server.
 *
 * @param {Error|string|null} error     - The error object or null for info events
 * @param {string}            component - Which component fired this ("Login", "Dashboard", "Tasks")
 * @param {string}            type      - "error" | "warning" | "validation_error" | "save_error"
 *                                        "login" | "task_added" | "info"
 * @param {string}            [message] - Override message
 */
const logError = async (error, component, type = "error", message = null) => {
  try {
    const user = JSON.parse(localStorage.getItem("user"));
    await axios.post(`${OIP_API_BASE_URL}/errors`, {
      user:      user ? user.email : "anonymous",
      component,
      errorType: type,
      message:   message || (error instanceof Error ? error.message : String(error || "")),
      stack:     error instanceof Error ? error.stack : null,
      time:      new Date(),
    });
  } catch (err) {
    console.warn("[errorLogger] Failed to send to OIP:", err.message);
  }
};

export default logError;
