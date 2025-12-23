import { io, Socket } from "socket.io-client";
import { env } from "@/config/env";

class SocketService {
  private socket: Socket | null = null;

  connect() {
    if (!this.socket) {
      this.socket = io(env.VITE_SOCKET_URL, {
        auth: {
          token: localStorage.getItem("token"),
        },
      });

      this.socket.on("connect", () => {
        console.log("Connected to socket server");
      });

      this.socket.on("connect_error", (error) => {
        console.error("Socket connection error:", error);
      });
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  getSocket() {
    return this.socket;
  }
}

export const socketService = new SocketService();
