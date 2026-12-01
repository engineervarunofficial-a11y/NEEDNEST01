import nodemailer from 'nodemailer';
import prisma from './prisma.js';

let cachedTransporter = null;

function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }
  cachedTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT || 587) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return cachedTransporter;
}

export async function createNotification({ userId, type = 'SYSTEM', title, message, link = null }) {
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) return null;

  const notifyInApp = user.profile?.notifyInApp ?? true;
  let notification = null;

  if (notifyInApp) {
    notification = await prisma.notification.create({
      data: {
        userId,
        type,
        title,
        message,
        link,
      },
    });
  }

  const notifyEmail = user.profile?.notifyEmail ?? false;
  const transporter = getTransporter();
  if (notifyEmail && transporter && user.email) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || 'NEEDNEST <noreply@neednest.example>',
        to: user.email,
        subject: `[NEEDNEST] ${title}`,
        text: `${message}${link ? `\n\nOpen in NEEDNEST: ${process.env.FRONTEND_URL || 'http://localhost:5173'}${link}` : ''}`,
      });
    } catch (err) {
      console.warn('Optional email notification skipped:', err.message);
    }
  }

  return notification;
}

export async function notifyAdmins({ type = 'SYSTEM', title, message, link = '/admin' }) {
  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN', isActive: true },
    select: { id: true },
  });
  await Promise.all(
    admins.map((admin) => createNotification({ userId: admin.id, type, title, message, link }))
  );
}
