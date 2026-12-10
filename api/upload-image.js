import { put } from '@vercel/blob';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const adminToken = req.headers['x-admin-token'];
  if (!process.env.ADMIN_TOKEN || adminToken !== process.env.ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Invalid admin token' });
  }

  const rawName = req.query.filename || `warda-${Date.now()}.jpg`;
  const safeName = String(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');

  try {
    const blob = await put(`warda-clothing/${Date.now()}-${safeName}`, req, {
      access: 'public',
      addRandomSuffix: true
    });

    return res.status(200).json({ url: blob.url });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Upload failed' });
  }
}
