const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  maxHttpBufferSize: 2 * 1024 * 1024 // 2MB
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

io.on('connection', (socket) => {
  socket.on('join-room', ({ roomId, userName, avatar }) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.userName = userName || '名無し';
    socket.avatar = avatar || '';

    socket.to(roomId).emit('user-joined', {
      id: socket.id,
      userName: socket.userName,
      avatar: socket.avatar
    });
  });

  socket.on('update-profile', ({ roomId, userName, avatar }) => {
    socket.userName = userName || '名無し';
    socket.avatar = avatar || '';
    if (roomId) {
      socket.to(roomId).emit('profile-updated', {
        id: socket.id,
        userName: socket.userName,
        avatar: socket.avatar
      });
    }
  });

  socket.on('offer', ({ to, offer, userName, avatar }) => {
    io.to(to).emit('offer', {
      from: socket.id,
      offer,
      userName: userName || socket.userName,
      avatar: avatar ?? socket.avatar
    });
  });

  socket.on('answer', ({ to, answer }) => {
    io.to(to).emit('answer', { from: socket.id, answer });
  });

  socket.on('ice-candidate', ({ to, candidate }) => {
    io.to(to).emit('ice-candidate', { from: socket.id, candidate });
  });

  socket.on('chat-message', ({ roomId, userName, avatar, text }) => {
    io.to(roomId).emit('chat-message', {
      userName: userName || '名無し',
      avatar: avatar || '',
      text,
      time: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
    });
  });

  socket.on('disconnect', () => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit('user-left', { id: socket.id });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
