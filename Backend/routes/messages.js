import express from 'express';
import mongoose from 'mongoose';
import Message from '../models/Message.js';
import User from '../models/User.js';

const router = express.Router();

// GET all chat partners for a user
router.get('/', async (req, res) => {
  const userId = req.user.id;
  
  try {
    const user = await User.findById(userId).lean();
    const userAvatar = user.avatar;

    // Retrieve messages where the user is either the sender or receiver
    const messages = await Message.find({
      $or: [{ senderId: userId }, { receiverId: userId }]
    }).populate('senderId', 'name avatar')
      .populate('receiverId', 'name avatar')
      .lean();

    // Reduce messages to a unique list of chat partners
    const uniqueChatPartners = new Set();
    const chatListData = [];

    messages.forEach(message => {
      const partner = message.senderId._id.toString() === userId ? message.receiverId : message.senderId;
      const partnerId = partner._id.toString();

      // If this partner hasn't been added yet, add them to the results
      if (!uniqueChatPartners.has(partnerId)) {
        uniqueChatPartners.add(partnerId);
        chatListData.push({
          partnerId,
          partnerName: partner.name,
          partnerAvatar: partner.avatar
        });
      }
    });

    res.status(200).json({ success: true, userAvatar, data: chatListData });
  } catch (error) {
    console.error('Error retrieving chat data:', error);
    res.status(400).json({ success: false, error: 'Failed to fetch chat data' });
  }
});

// Get unread message notifications grouped by sender
router.get('/notifications', async (req, res) => {
  const userId = req.user.id;

  try {
    const unreadMessages = await Message.find({
      receiverId: userId,
      $or: [{ read: false }, { read: { $exists: false } }]
    })
      .sort({ timestamp: -1 })
      .populate('senderId', 'name avatar')
      .lean();

    const groupedNotifications = unreadMessages.reduce((acc, msg) => {
      const sender = msg.senderId;
      const senderKey = sender._id.toString();
      if (!acc[senderKey]) {
        acc[senderKey] = {
          senderId: senderKey,
          senderName: sender.name,
          senderAvatar: sender.avatar,
          latestMessage: msg.message,
          latestTimestamp: msg.timestamp,
          count: 0
        };
      }
      acc[senderKey].count += 1;
      // Only update latest message if this message is newer
      if (msg.timestamp > acc[senderKey].latestTimestamp) {
        acc[senderKey].latestMessage = msg.message;
        acc[senderKey].latestTimestamp = msg.timestamp;
      }
      return acc;
    }, {});

    res.status(200).json({
      success: true,
      data: Object.values(groupedNotifications)
    });
  } catch (error) {
    console.error('Error retrieving notifications:', error);
    res.status(400).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// Mark notifications from a sender as read
router.post('/notifications/read', async (req, res) => {
  const userId = req.user.id;
  const { senderId } = req.body;

  if (!senderId || !mongoose.Types.ObjectId.isValid(senderId)) {
    return res.status(400).json({ success: false, error: 'Valid senderId is required' });
  }

  try {
    await Message.updateMany(
      { senderId, receiverId: userId, $or: [{ read: false }, { read: { $exists: false } }] },
      { read: true }
    );
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Failed to mark notifications as read:', error);
    res.status(400).json({ success: false, error: 'Failed to update notifications' });
  }
});

// Mark all messages in a chat as read
router.post('/read', async (req, res) => {
  const userId = req.user.id;
  const { partnerId } = req.body;

  if (!partnerId || !mongoose.Types.ObjectId.isValid(partnerId)) {
    return res.status(400).json({ success: false, error: 'Valid partnerId is required' });
  }

  try {
    await Message.updateMany(
      { senderId: partnerId, receiverId: userId, $or: [{ read: false }, { read: { $exists: false } }] },
      { read: true }
    );
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Failed to mark chat as read:', error);
    res.status(400).json({ success: false, error: 'Failed to update messages' });
  }
});

// GET all messages between two users
router.get('/:userId', async (req, res) => {
  const userId = req.user.id;
  const { userId: partnerId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(partnerId)) {
    return res.status(400).json({ success: false, error: 'Invalid user id' });
  }

  try {
    const messages = await Message.find({
      $or: [
        { senderId: userId, receiverId: partnerId },
        { senderId: partnerId, receiverId: userId }
      ]
    }).sort({ timestamp: 1 }); // Sort by timestamp ascending
    res.status(200).json({ success: true, data: messages });
  } catch (error) {
    console.error('Failed to retrieve messages:', error);
    res.status(400).json({ success: false, error: 'Failed to retrieve messages' });
  }
});

export default router;
