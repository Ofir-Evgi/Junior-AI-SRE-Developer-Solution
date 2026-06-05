import { Router } from 'express';
import { pool, withTransaction } from '../db.js';
import { requireAuth } from '../auth.js';
import { asyncHandler, HttpError, sleep } from '../util.js';
import { config } from '../config.js';
import { paymentAttemptsTotal, paymentFailuresTotal, paymentDuration } from '../metrics.js';
import { logger } from '../logger.js';

const router = Router();
router.use(requireAuth);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const startTime = Date.now();
    
    try {
      const { order_id, card_number } = (req.body ?? {}) as {
        order_id?: number;
        card_number?: string;
      };
      if (!order_id || !card_number) {
        paymentFailuresTotal.labels('invalid_input').inc();
        logger.warn('payment_failed', {
          user_id: req.user!.id,
          checkout_id: order_id,
          error_message: 'Invalid input - missing order_id or card_number'
        });
        throw new HttpError(400, 'invalid_input');
      }

      const [[order]] = await pool.execute<any[]>(
        'SELECT id, user_id, total_cents, status FROM orders WHERE id = ?',
        [order_id]
      );
      if (!order || (order as { user_id: number }).user_id !== req.user!.id) {
        paymentFailuresTotal.labels('order_not_found').inc();
        logger.warn('payment_failed', {
          user_id: req.user!.id,
          checkout_id: order_id,
          error_message: 'Order not found'
        });
        throw new HttpError(404, 'order_not_found');
      }
      if ((order as { status: string }).status !== 'pending_payment') {
        paymentFailuresTotal.labels('order_not_payable').inc();
        logger.warn('payment_failed', {
          user_id: req.user!.id,
          checkout_id: order_id,
          payment_status: (order as { status: string }).status,
          error_message: `Order is in status ${(order as { status: string }).status}`
        });
        throw new HttpError(
          409,
          'order_not_payable',
          `order is in status ${(order as { status: string }).status}`
        );
      }

      // Record payment attempt
      paymentAttemptsTotal.labels('attempted').inc();
      
      // Log payment started
      logger.info('payment_started', {
        user_id: req.user!.id,
        checkout_id: order_id,
        payment_status: 'started'
      });

      // Simulate calling out to a mock payment provider.
      const latency =
        config.paymentLatencyMsMin +
        Math.floor(Math.random() * (config.paymentLatencyMsMax - config.paymentLatencyMsMin));
      await sleep(latency);

      const failed = Math.random() < config.paymentFailureRate;
      const status = failed ? 'failed' : 'succeeded';
      const provider = 'mock-stripe';
      const orderId = (order as { id: number }).id;
      const totalCents = (order as { total_cents: number }).total_cents;

      await withTransaction(async (conn) => {
        await conn.execute(
          'INSERT INTO payments (order_id, status, provider, amount_cents) VALUES (?, ?, ?, ?)',
          [orderId, status, provider, totalCents]
        );
        await conn.execute('UPDATE orders SET status = ? WHERE id = ?', [
          failed ? 'payment_failed' : 'paid',
          orderId,
        ]);
      });

      const duration = (Date.now() - startTime) / 1000;

      if (failed) {
        paymentFailuresTotal.labels('payment_declined').inc();
        paymentAttemptsTotal.labels('failed').inc();
        paymentDuration.labels('failed').observe(duration);
        
        // Log payment failed
        logger.warn('payment_failed', {
          user_id: req.user!.id,
          checkout_id: orderId,
          payment_status: 'failed',
          error_message: 'Mock provider declined the charge',
          duration_ms: Date.now() - startTime
        });
        
        throw new HttpError(402, 'payment_declined', 'mock provider declined the charge');
      }

      // Record successful payment
      paymentAttemptsTotal.labels('success').inc();
      paymentDuration.labels('success').observe(duration);
      
      // Log payment completed
      logger.info('payment_completed', {
        user_id: req.user!.id,
        checkout_id: orderId,
        payment_status: 'completed',
        duration_ms: Date.now() - startTime
      });

      res.json({ order_id: orderId, status: 'paid', amount_cents: totalCents });
    } catch (error) {
      // Record payment duration for failures too (if not already recorded)
      const duration = (Date.now() - startTime) / 1000;
      if (!(error instanceof HttpError && error.code === 'payment_declined')) {
        paymentDuration.labels('failed').observe(duration);
      }
      throw error;
    }
  })
);

export default router;