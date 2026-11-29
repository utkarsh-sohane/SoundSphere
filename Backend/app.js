import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { authenticateToken, optionalAuthenticateToken } from './utils/auth.js';
import cultureRouter from './routes/culture.js';
import { startNewsFeed } from './utils/newsFeed.js';
import { setIO } from './utils/socket.js';
import playlistRouter from './routes/playlists.js';
import tracksRouter from './routes/tracks.js';
import messagesRouter from './routes/messages.js';
import driveRouter from './routes/drive.js';
import favoritesRouter from './routes/favorites.js';
import loginRouter from './routes/login.js';
import postsRouter from './routes/posts.js';
import searchRouter from './routes/search.js';
import usersRouter from './routes/users.js';
import aiRouter from './routes/ai.js';

import dbConnect from './utils/dbConnect.js';
await dbConnect();

// socket.io
import { Server } from 'socket.io';
import { createServer } from 'http';
import { sendMessage } from './utils/userUtils.js';

const app = express();
const port = process.env.PORT || 8000;

// Sites allowed to call the API and open a socket. Local dev ports are always
// allowed; add the deployed frontend with CLIENT_ORIGIN (comma-separated, no trailing slash).
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://localhost:8000',
  ...(process.env.CLIENT_ORIGIN || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean),
];
const corsOptions = {
  // Requests with no Origin header (curl, server-to-server) are allowed
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  credentials: true,
};

const server = createServer(app);
const io = new Server(server, {
  cors: { ...corsOptions, methods: ['GET', 'POST'] }
});

setIO(io);
startNewsFeed().catch((e) => console.error('Could not start news feed:', e.message));

// Handling socket.io connections
io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  console.log(`User connected: ${userId}`);
  
  socket.join(userId);  // Join a room with the user's ID

  // Handling private messages
  socket.on('privateMessage', async ({ senderId, receiverId, message }) => {
    try {
      await sendMessage(senderId, receiverId, message); // Save the message to the database
      io.to(receiverId).emit('newMessage', { senderId, message }); // Emit the message to the receiver
    } catch (error) {
      console.error('Error sending message:', error);
    }
  });

  // Handle user disconnection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${userId}`);
    socket.leave(userId);
  });
});

// Express middleware setup
app.use(cors(corsOptions));
app.use(express.static('public'));
app.use(express.json());

// API routes
app.use('/api/favorites', authenticateToken, favoritesRouter);
app.use('/api/playlists', authenticateToken, playlistRouter);
app.use('/api/drive', authenticateToken, driveRouter);
app.use('/api/posts', authenticateToken, postsRouter);
app.use('/api/messages', authenticateToken, messagesRouter);
app.use('/api/ai', authenticateToken, aiRouter);

// Partly protected routes
app.use('/api/users', usersRouter);
app.use('/api/tracks', tracksRouter);

// Public routes
app.use('/api/login', loginRouter);
app.use('/api/search', searchRouter);
app.use('/api/culture', optionalAuthenticateToken, cultureRouter);

// Start the server with Socket.IO
server.listen(port, () => {
  console.log(`Server with Socket.IO listening on port ${port}`);
});
