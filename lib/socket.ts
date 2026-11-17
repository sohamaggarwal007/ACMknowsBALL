"use client";

import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (typeof window === "undefined") {
    // Server-side guard
    return null as unknown as Socket;
  }

  if (!socket) {
    socket = io({
      path: "/socket.io",
      autoConnect: false, // Sockets should NOT connect on idle/load
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }

  return socket;
}

/**
 * Explicitly connects socket only when starting matchmaking or in battle arena.
 */
export function connectSocket(): Socket {
  const s = getSocket();
  if (s && !s.connected) {
    s.connect();
  }
  return s;
}

/**
 * Disconnects socket when leaving battle or closing matchmaking modal.
 */
export function disconnectSocket(): void {
  if (socket && socket.connected) {
    socket.disconnect();
  }
}
