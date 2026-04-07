import { io } from "socket.io-client";
import { OIP_SOCKET_URL } from "./config";

const socket = io(OIP_SOCKET_URL);

export default socket;
