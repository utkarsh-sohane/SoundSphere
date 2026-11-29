import express from 'express';
import mongoose from 'mongoose';
import CultureNews from '../models/CultureNews.js';
import User from '../models/User.js';
import { authenticateToken, isAdmin } from '../utils/auth.js';
import { getIO } from '../utils/socket.js';
import { refreshNews, getLastFetchedAt, getSources } from '../utils/newsFeed.js';

const router = express.Router();

function attachReadStatus(articles, readIds = []) {
  const readSet = new Set(readIds.map(String));
  return articles.map((article) => ({
    ...article,
    isRead: readSet.has(String(article._id)),
  }));
}

async function getUserReadIds(userId) {
  const user = await User.findById(userId).select('readCultureNews').lean();
  return user?.readCultureNews?.map(String) || [];
}

// GET all culture news (public; enriches with read status when token present via req.user)
router.get('/news', async (req, res) => {
  try {
    const { category, limit = '30' } = req.query;
    const filter = category && category !== 'all' ? { category } : {};
    const take = Math.min(parseInt(limit, 10) || 30, 50);

    const articles = await CultureNews.find(filter)
      .sort({ publishedAt: -1 })
      .limit(take)
      .lean();

    let readIds = [];
    if (req.user?.id) {
      readIds = await getUserReadIds(req.user.id);
    }

    res.status(200).json({
      success: true,
      data: attachReadStatus(articles, readIds),
      lastFetchedAt: getLastFetchedAt(),
      sources: getSources(),
    });
  } catch (error) {
    console.error('Failed to fetch culture news:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch culture news' });
  }
});

// POST fetch the latest stories from the news feeds now (throttled to once a minute)
router.post('/refresh', authenticateToken, async (req, res) => {
  const result = await refreshNews({ manual: true });
  res.status(200).json({ success: true, ...result, lastFetchedAt: getLastFetchedAt() });
});

// GET single article
router.get('/news/:newsId', async (req, res) => {
  const { newsId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(newsId)) {
    return res.status(400).json({ success: false, error: 'Invalid news id' });
  }

  try {
    const article = await CultureNews.findById(newsId).lean();
    if (!article) {
      return res.status(404).json({ success: false, error: 'Article not found' });
    }

    let isRead = false;
    if (req.user?.id) {
      const readIds = await getUserReadIds(req.user.id);
      isRead = readIds.includes(String(article._id));
    }

    res.status(200).json({ success: true, data: { ...article, isRead } });
  } catch (error) {
    console.error('Failed to fetch article:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch article' });
  }
});

// GET unread culture notifications for logged-in user
router.get('/notifications', authenticateToken, async (req, res) => {
  const userId = req.user.id;

  try {
    const readIds = await getUserReadIds(userId);
    const unread = await CultureNews.find({ _id: { $nin: readIds } })
      .sort({ publishedAt: -1 })
      .limit(20)
      .lean();

    res.status(200).json({
      success: true,
      unreadCount: unread.length,
      data: unread,
    });
  } catch (error) {
    console.error('Failed to fetch culture notifications:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// POST mark culture news as read
router.post('/notifications/read', authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const { newsId, all } = req.body;

  try {
    if (all) {
      const allIds = await CultureNews.find().select('_id').lean();
      await User.findByIdAndUpdate(userId, {
        $addToSet: { readCultureNews: { $each: allIds.map((a) => a._id) } },
      });
      return res.status(200).json({ success: true });
    }

    if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
      return res.status(400).json({ success: false, error: 'Valid newsId or all:true required' });
    }

    await User.findByIdAndUpdate(userId, {
      $addToSet: { readCultureNews: newsId },
    });

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Failed to mark culture news read:', error);
    res.status(500).json({ success: false, error: 'Failed to update read status' });
  }
});

// POST create culture news (admin) — emits socket event
router.post('/news', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { title, summary, content, category, tags, isBreaking, url, image } = req.body;

    if (!title || !summary) {
      return res.status(400).json({ success: false, error: 'title and summary are required' });
    }

    const article = await CultureNews.create({
      title,
      summary,
      content: content || '',
      category: category || 'music',
      tags: Array.isArray(tags) ? tags.slice(0, 6) : [],
      isBreaking: Boolean(isBreaking),
      url,
      image,
      source: 'SoundSphere',
      publishedAt: new Date(),
    });

    const io = getIO();
    if (io) {
      io.emit('newCultureNews', {
        _id: article._id,
        title: article.title,
        summary: article.summary,
        category: article.category,
        source: article.source,
        isBreaking: article.isBreaking,
        publishedAt: article.publishedAt,
      });
    }

    res.status(201).json({ success: true, data: article });
  } catch (error) {
    console.error('Failed to create culture news:', error);
    res.status(500).json({ success: false, error: 'Failed to create article' });
  }
});

export default router;
