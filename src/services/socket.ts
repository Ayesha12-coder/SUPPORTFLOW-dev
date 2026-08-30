import { io, Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    // In browser, connects to current host (or 3000)
    socketInstance = io(window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      console.log('⚡ Socket.IO Connected to SupportFlow server:', socketInstance?.id);
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('⚡ Socket.IO Disconnected:', reason);
    });
  }

  return socketInstance;
}

export function joinTicketRoom(ticketId: string) {
  const socket = getSocket();
  socket.emit('join:ticket', ticketId);
}

export function leaveTicketRoom(ticketId: string) {
  const socket = getSocket();
  socket.emit('leave:ticket', ticketId);
}

export function joinAgentsRoom() {
  const socket = getSocket();
  socket.emit('join:agents');
}

export function joinUserRoom(userId: string) {
  const socket = getSocket();
  socket.emit('join:user', userId);
}

export function sendTypingStatus(ticketId: string, userName: string, userRole: string, isTyping: boolean) {
  const socket = getSocket();
  if (isTyping) {
    socket.emit('typing:start', { ticketId, userName, userRole });
  } else {
    socket.emit('typing:stop', { ticketId, userName });
  }
}
