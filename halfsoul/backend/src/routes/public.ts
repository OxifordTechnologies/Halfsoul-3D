import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../config/db';

const router = Router();

router.use((req, res, next) => {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  }
  next();
});

router.get('/projects', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM projects p
       LEFT JOIN project_categories c ON p.category_id = c.id
       WHERE p.status = 'published'
       ORDER BY p.is_featured DESC, p.display_order ASC, p.created_at DESC`
    );
    res.json({ data: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load projects' });
  }
});

router.get('/projects/:slug', async (req, res) => {
  try {
    const [rows] = await pool.query<any[]>(
      `SELECT p.*, c.name AS category_name
       FROM projects p
       LEFT JOIN project_categories c ON p.category_id = c.id
       WHERE p.slug = ? AND p.status = 'published' LIMIT 1`,
      [req.params.slug]
    );
    if (!rows.length) return res.status(404).json({ error: 'Project not found' });
    const [images] = await pool.query(
      'SELECT id, image_url, caption, display_order FROM project_images WHERE project_id = ? ORDER BY display_order ASC',
      [rows[0].id]
    );
    res.json({ data: { ...rows[0], images } });
  } catch {
    res.status(500).json({ error: 'Failed to load project details' });
  }
});

router.get('/services', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM services WHERE is_active = TRUE ORDER BY display_order ASC'
    );
    res.json({ data: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load services' });
  }
});

router.get('/testimonials', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, client_name, content, rating, client_photo, project_reference, created_at FROM testimonials WHERE status = 'approved' ORDER BY created_at DESC"
    );
    res.json({ data: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load testimonials' });
  }
});

router.get('/about', async (_req, res) => {
  try {
    const [rows] = await pool.query<any[]>('SELECT * FROM about_content WHERE id = 1 LIMIT 1');
    res.json({ data: rows[0] || null });
  } catch {
    res.status(500).json({ error: 'Failed to load about content' });
  }
});

router.get('/settings', async (_req, res) => {
  try {
    const [rows] = await pool.query<any[]>('SELECT * FROM website_settings WHERE id = 1 LIMIT 1');
    res.json({ data: rows[0] || null });
  } catch {
    res.status(500).json({ error: 'Failed to load website settings' });
  }
});

const enquirySchema = z.object({
  name: z.string().trim().min(2).max(140),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().max(40).optional().default(''),
  project_type: z.string().trim().min(2).max(140),
  budget_range: z.string().trim().max(100).optional().default(''),
  message: z.string().trim().min(5).max(3000),
});

router.post('/enquiries', async (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid enquiry data', details: parsed.error.flatten() });
  }
  const { name, email, phone, project_type, budget_range, message } = parsed.data;
  try {
    const [result] = await pool.query<any>(
      'INSERT INTO enquiries (name, email, phone, project_type, budget_range, message) VALUES (?, ?, ?, ?, ?, ?)',
      [name, email, phone || null, project_type, budget_range || null, message]
    );
    res.status(201).json({ message: 'Enquiry submitted successfully', id: result.insertId });
  } catch {
    res.status(500).json({ error: 'Failed to submit enquiry' });
  }
});

export default router;
