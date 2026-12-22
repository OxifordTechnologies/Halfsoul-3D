import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { pool } from '../config/db';
import { requireAdmin, AuthRequest } from '../middleware/auth';

const router = Router();

const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.mimetype);
    cb(null, ok);
  },
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
  try {
    const [rows] = await pool.query<any[]>('SELECT * FROM admins WHERE email = ? LIMIT 1', [email]);
    const admin = rows[0];
    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      process.env.JWT_SECRET || 'dev-secret',
      { expiresIn: '7d' }
    );
    res.json({ token, admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role } });
  } catch {
    res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/auth/logout', (_req, res) => {
  res.json({ message: 'Logged out' });
});

router.use(requireAdmin);

router.get('/dashboard', async (_req: AuthRequest, res) => {
  try {
    const [[projStats]] = await pool.query<any[]>(
      "SELECT COUNT(*) AS total, SUM(status = 'published') AS published FROM projects"
    );
    const [[enqStats]] = await pool.query<any[]>(
      "SELECT COUNT(*) AS total, SUM(status = 'pending') AS pending FROM enquiries"
    );
    const [[svcStats]] = await pool.query<any[]>('SELECT COUNT(*) AS total FROM services');
    const [[revStats]] = await pool.query<any[]>('SELECT COUNT(*) AS total FROM testimonials');
    res.json({
      projects: projStats,
      enquiries: enqStats,
      services: svcStats.total,
      testimonials: revStats.total,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  }
});

router.post('/media', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No valid image file uploaded' });
  const fileUrl = `/uploads/${req.file.filename}`;
  await pool.query(
    'INSERT INTO media_assets (file_name, file_url, mime_type, size_bytes) VALUES (?, ?, ?, ?)',
    [req.file.originalname, fileUrl, req.file.mimetype, req.file.size]
  );
  res.status(201).json({ file_url: fileUrl, file_name: req.file.originalname });
});

router.post('/projects', async (req, res) => {
  const { title, slug, category_id, location, description, cover_image, is_featured, status } = req.body;
  const [result] = await pool.query<any>(
    'INSERT INTO projects (title, slug, category_id, location, description, cover_image, is_featured, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [title, slug, category_id || null, location || null, description, cover_image, !!is_featured, status || 'published']
  );
  res.status(201).json({ id: result.insertId });
});

router.put('/projects/:id', async (req, res) => {
  const { title, slug, category_id, location, description, cover_image, is_featured, status } = req.body;
  await pool.query(
    'UPDATE projects SET title=?, slug=?, category_id=?, location=?, description=?, cover_image=?, is_featured=?, status=? WHERE id=?',
    [title, slug, category_id || null, location || null, description, cover_image, !!is_featured, status || 'published', req.params.id]
  );
  res.json({ updated: true });
});

router.delete('/projects/:id', async (req, res) => {
  await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
  res.json({ deleted: true });
});

router.post('/services', async (req, res) => {
  const { title, description, image_url, features, display_order, is_active } = req.body;
  const [result] = await pool.query<any>(
    'INSERT INTO services (title, description, image_url, features, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)',
    [title, description, image_url || null, features ? JSON.stringify(features) : null, display_order || 0, is_active ?? true]
  );
  res.status(201).json({ id: result.insertId });
});

router.put('/services/:id', async (req, res) => {
  const { title, description, image_url, features, display_order, is_active } = req.body;
  await pool.query(
    'UPDATE services SET title=?, description=?, image_url=?, features=?, display_order=?, is_active=? WHERE id=?',
    [title, description, image_url || null, features ? JSON.stringify(features) : null, display_order || 0, is_active ?? true, req.params.id]
  );
  res.json({ updated: true });
});

router.delete('/services/:id', async (req, res) => {
  await pool.query('DELETE FROM services WHERE id = ?', [req.params.id]);
  res.json({ deleted: true });
});

router.get('/enquiries', async (req, res) => {
  const status = req.query.status as string | undefined;
  const [rows] = status
    ? await pool.query('SELECT * FROM enquiries WHERE status = ? ORDER BY created_at DESC', [status])
    : await pool.query('SELECT * FROM enquiries ORDER BY created_at DESC');
  res.json({ data: rows });
});

router.put('/enquiries/:id', async (req, res) => {
  const { status, internal_notes } = req.body;
  await pool.query('UPDATE enquiries SET status = ?, internal_notes = ? WHERE id = ?', [
    status,
    internal_notes || null,
    req.params.id,
  ]);
  res.json({ updated: true });
});

router.post('/testimonials', async (req, res) => {
  const { client_name, content, rating, project_reference, status } = req.body;
  const [result] = await pool.query<any>(
    'INSERT INTO testimonials (client_name, content, rating, project_reference, status) VALUES (?, ?, ?, ?, ?)',
    [client_name, content, rating || 5, project_reference || null, status || 'approved']
  );
  res.status(201).json({ id: result.insertId });
});

router.put('/testimonials/:id', async (req, res) => {
  const { client_name, content, rating, project_reference, status } = req.body;
  await pool.query(
    'UPDATE testimonials SET client_name=?, content=?, rating=?, project_reference=?, status=? WHERE id=?',
    [client_name, content, rating || 5, project_reference || null, status || 'approved', req.params.id]
  );
  res.json({ updated: true });
});

router.put('/about', async (req, res) => {
  const { heading, description, philosophy, mission, vision } = req.body;
  await pool.query(
    'UPDATE about_content SET heading=?, description=?, philosophy=?, mission=?, vision=? WHERE id = 1',
    [heading, description, philosophy || null, mission || null, vision || null]
  );
  res.json({ updated: true });
});

router.put('/settings', async (req, res) => {
  const { logo_url, whatsapp_number, email, website_url, instagram_url, hero_headline, hero_subtext, footer_text, seo_title, seo_description } = req.body;
  await pool.query(
    'UPDATE website_settings SET logo_url=?, whatsapp_number=?, email=?, website_url=?, instagram_url=?, hero_headline=?, hero_subtext=?, footer_text=?, seo_title=?, seo_description=? WHERE id = 1',
    [logo_url, whatsapp_number, email, website_url, instagram_url || null, hero_headline, hero_subtext, footer_text, seo_title, seo_description]
  );
  res.json({ updated: true });
});

export default router;
