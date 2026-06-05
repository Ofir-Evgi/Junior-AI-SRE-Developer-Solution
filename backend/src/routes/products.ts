import { Router } from 'express';
import { pool } from '../db.js';
import { asyncHandler, HttpError } from '../util.js';
import { catalogRequestsTotal } from '../metrics.js';
import { logger } from '../logger.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, category, sort } = req.query as {
      search?: string;
      category?: string;
      sort?: string;
    };
    
    // Record catalog request metrics
    catalogRequestsTotal.labels(
      'list',
      search ? 'true' : 'false',
      category ? 'true' : 'false'
    ).inc();
    
    const clauses: string[] = [];
    const params: (string | number)[] = [];

    if (search) {
      clauses.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ?)');
      const needle = `%${search.toLowerCase()}%`;
      params.push(needle, needle);
    }
    if (category) {
      clauses.push('category = ?');
      params.push(category);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const order = sort === 'price' ? 'ORDER BY price_cents ASC' : 'ORDER BY name';

    const [rows] = await pool.execute<any[]>(
      `SELECT id, sku, name, category, price_cents, stock FROM products ${where} ${order} LIMIT 200`,
      params
    );
    
    // Log catalog viewed event
    logger.info('catalog_viewed', {
      search: search || undefined,
      category: category || undefined,
      sort: sort || undefined,
      results_count: rows.length
    });
    
    res.json({ products: rows });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const [[row]] = await pool.execute<any[]>(
      'SELECT id, sku, name, description, category, price_cents, stock FROM products WHERE id = ?',
      [req.params['id']!]
    );
    if (!row) throw new HttpError(404, 'not_found');
    res.json({ product: row });
  })
);

// Intentionally non-trivial: "customers also bought" via self-join across orders.
// No supporting indexes — a realistic slow query worth observing.
router.get(
  '/:id/related',
  asyncHandler(async (req, res) => {
    const [rows] = await pool.execute<any[]>(
      `
      SELECT p.id, p.name, p.price_cents, COUNT(*) AS co_purchase_count
      FROM order_items oi1
      JOIN order_items oi2 ON oi1.order_id = oi2.order_id AND oi1.product_id != oi2.product_id
      JOIN products p ON p.id = oi2.product_id
      WHERE oi1.product_id = ?
      GROUP BY p.id, p.name, p.price_cents
      ORDER BY co_purchase_count DESC
      LIMIT 5
      `,
      [req.params['id']!]
    );
    res.json({ related: rows });
  })
);

export default router;
