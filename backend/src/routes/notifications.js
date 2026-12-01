import express from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Notifications fetch error:', err);
    return res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

router.patch('/read-all', async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    return res.status(500).json({ error: 'Unable to update notifications.' });
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const existing = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user.id) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    const updated = await prisma.notification.update({
      where: { id: existing.id },
      data: { isRead: true },
    });
    return res.json({ notification: updated });
  } catch (err) {
    console.error('Mark notification read error:', err);
    return res.status(500).json({ error: 'Unable to mark notification as read.' });
  }
});

export default router;
