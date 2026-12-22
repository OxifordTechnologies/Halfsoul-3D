import bcrypt from 'bcryptjs';
import { pool } from '../config/db';

async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const adminHash = await bcrypt.hash('HalfSoul@2026', 12);
    await conn.query(
      `INSERT IGNORE INTO admins (email, password_hash, name, role) VALUES (?, ?, ?, ?)`,
      ['admin@halfsoul.com', adminHash, 'HALF SOUL Admin', 'super_admin']
    );

    await conn.query(
      `INSERT IGNORE INTO project_categories (name, slug) VALUES ('Residential', 'residential'), ('Architecture', 'architecture'), ('Commercial', 'commercial')`
    );

    await conn.query(
      `INSERT IGNORE INTO about_content (id, heading, description, philosophy, mission, vision) VALUES (1, ?, ?, ?, ?, ?)`,
      [
        'More Than Just Interiors.',
        'At HALF SOUL, we believe a space should be more than visually beautiful. It should reflect the people who live in it, the moments they create, and the stories they carry. We bring together creativity, functionality, and thoughtful craftsmanship to design interiors that feel personal, timeless, and truly yours. Every detail has a purpose, and every space has a soul.',
        'Minimalism, balance, and spatial harmony.',
        'To shape personal, timeless interiors with purpose and soul.',
        'To be the other half of every home and studio we touch.'
      ]
    );

    await conn.query(
      `INSERT IGNORE INTO website_settings (id, hero_subtext, seo_description) VALUES (1, ?, ?)`,
      [
        'We transform spaces into meaningful experiences through thoughtful design, timeless aesthetics, and attention to every detail.',
        'HALF SOUL Interior Design Studio — Spaces Designed to Feel Like You.'
      ]
    );

    const services = [
      ['Residential Interior Design', 'Homes shaped around people, warmth, and daily rituals.', 1],
      ['Commercial Interior Design', 'Brand-aligned studios, offices, and hospitality spaces.', 2],
      ['Space Planning', 'Functional layouts balancing flow, light, and proportion.', 3],
      ['3D Visualization', 'Photorealistic architectural previews before execution.', 4],
      ['Custom Furniture & Styling', 'Bespoke pieces and curated finishing touches.', 5],
      ['Renovation & Remodeling', 'Thoughtful transformations of existing structures.', 6],
    ];
    const [existingSvc] = await conn.query<any[]>('SELECT COUNT(*) as c FROM services');
    if (existingSvc[0].c === 0) {
      for (const [title, desc, order] of services) {
        await conn.query(
          'INSERT INTO services (title, description, display_order, is_active) VALUES (?, ?, ?, TRUE)',
          [title, desc, order]
        );
      }
    }

    await conn.commit();
    console.log('HALF SOUL database seeded successfully.');
  } catch (err) {
    await conn.rollback();
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

seed();
