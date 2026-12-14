import { Server as SocketIOServer } from "socket.io";

export class RoomService {
  constructor(private io: SocketIOServer) {}

  emitToSession(
    sessionId: string,
    event: string,
    data: any,
    excludeSocketId?: string
  ) {
    const room = `session:${sessionId}`;
    if (excludeSocketId) {
      this.io.to(room).except(excludeSocketId).emit(event, data);
    } else {
      this.io.to(room).emit(event, data);
    }
  }

  emitToTeachers(
    sessionId: string,
    event: string,
    data: any,
    excludeSocketId?: string
  ) {
    const room = `teacher:${sessionId}`;

    if (excludeSocketId) {
      this.io.to(room).except(excludeSocketId).emit(event, data);
    } else {
      this.io.to(room).emit(event, data);
    }
  }

  emitToStudents(sessionId: string, event: string, data: any, excludeSocketId?: string) {
    const sessionRoom = `session:${sessionId}`;
    const teacherRoom = `teacher:${sessionId}`;
    
    const allSockets = this.io.sockets.adapter.rooms.get(sessionRoom) || new Set();
    const teacherSockets = this.io.sockets.adapter.rooms.get(teacherRoom) || new Set();
    
    const studentSockets = Array.from(allSockets).filter(socketId => 
      !teacherSockets.has(socketId) && socketId !== excludeSocketId
    );
    
    studentSockets.forEach(socketId => {
      this.io.to(socketId).emit(event, data);
    });
    
  }

  emitToSocket(socketId: string, event: string, data: any) {
    this.io.to(socketId).emit(event, data);
  }

  emitNewResponse(sessionId: string, payload: any, excludeSocketId?: string) {
    const teacherRoom = `teacher:${sessionId}`;
    const sessionRoom = `session:${sessionId}`;

    if (excludeSocketId) {
      this.io
        .to(teacherRoom)
        .except(excludeSocketId)
        .emit("new_response", payload);
    } else {
      this.io.to(teacherRoom).emit("new_response", payload);
    }

    if (excludeSocketId) {
      this.io
        .to(sessionRoom)
        .except(excludeSocketId)
        .emit("new_response", payload);
    } else {
      this.io.to(sessionRoom).emit("new_response", payload);
    }
  }

  isSocketInRoom(socketId: string, room: string): boolean {
    const roomSockets = this.io.sockets.adapter.rooms.get(room);
    return roomSockets ? roomSockets.has(socketId) : false;
  }

  getSocketsInRoom(room: string): string[] {
    const roomSockets = this.io.sockets.adapter.rooms.get(room);
    return roomSockets ? Array.from(roomSockets) : [];
  }

  removeSocketFromRoom(socketId: string, room: string) {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.leave(room);
    }
  }
}
