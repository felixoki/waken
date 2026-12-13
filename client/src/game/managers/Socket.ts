import { io, Socket } from "socket.io-client";

class SocketManager {
  private static instance: SocketManager;
  private socket: Socket | null = null;
  private isConnected: boolean = false;

  private constructor() {}

  static getInstance(): SocketManager {
    if (!SocketManager.instance) SocketManager.instance = new SocketManager();

    return SocketManager.instance;
  }
  
  init(url: string, path: string, token: string): Socket {
    if (this.socket && this.isConnected) return this.socket;

    this.socket = io(url, { path, transports: ["websocket"], auth: { token } });

    this.socket.on("connect", () => {
      this.isConnected = true;
    });

    this.socket.on("disconnect", () => {
      this.isConnected = false;
    });

    return this.socket;
  }

  on<T extends unknown[]>(event: string, callback: (...args: T) => void): void {
    this.socket?.on(event, callback as (...args: unknown[]) => void);
  }

  off<T extends unknown[]>(
    event: string,
    callback?: (...args: T) => void,
  ): void {
    if (callback) {
      this.socket?.off(event, callback as (...args: unknown[]) => void);
      return;
    }

    this.socket?.off(event);
  }

  emit(event: string, ...args: unknown[]): void {
    this.socket?.emit(event, ...args);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

export default SocketManager.getInstance();
