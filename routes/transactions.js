const express = require('express');
const { verifyToken } = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// Get Transactions History - GET /api/transactions
router.get('/', verifyToken, (req, res) => {
  db.all(
    `SELECT t.id, t.type, t.amount, t.description, t.status, t.created_at 
     FROM transactions t
     JOIN stores s ON t.store_id = s.id
     WHERE s.user_id = ?
     ORDER BY t.created_at DESC`,
    [req.userId],
    (err, transactions) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch transactions' });
      }

      res.json({
        transactions: transactions || []
      });
    }
  );
});

// Withdraw - POST /api/transactions/withdraw
router.post('/withdraw', verifyToken, (req, res) => {
  const { amount, description } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount required' });
  }

  // Get store for this user
  db.get(
    'SELECT id, balance FROM stores WHERE user_id = ?',
    [req.userId],
    (err, store) => {
      if (err || !store) {
        return res.status(404).json({ error: 'Store not found' });
      }

      if (store.balance < amount) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }

      // Create withdrawal transaction
      db.run(
        `INSERT INTO transactions (store_id, type, amount, description, status)
         VALUES (?, ?, ?, ?, ?)`,
        [store.id, 'withdraw', amount, description || 'Withdrawal', 'completed'],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create withdrawal' });
          }

          // Update store balance
          db.run(
            'UPDATE stores SET balance = balance - ? WHERE id = ?',
            [amount, store.id],
            (updateErr) => {
              if (updateErr) {
                return res.status(500).json({ error: 'Failed to update balance' });
              }

              res.json({
                message: 'Withdrawal successful',
                transaction: {
                  id: this.lastID,
                  type: 'withdraw',
                  amount,
                  description: description || 'Withdrawal',
                  status: 'completed'
                }
              });
            }
          );
        }
      );
    }
  );
});

// Transfer - POST /api/transactions/transfer
router.post('/transfer', verifyToken, (req, res) => {
  const { toStoreId, amount, description } = req.body;

  if (!toStoreId || !amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid store ID and amount required' });
  }

  // Get store for this user
  db.get(
    'SELECT id, balance FROM stores WHERE user_id = ?',
    [req.userId],
    (err, fromStore) => {
      if (err || !fromStore) {
        return res.status(404).json({ error: 'Store not found' });
      }

      if (fromStore.balance < amount) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }

      // Check if recipient store exists
      db.get(
        'SELECT id FROM stores WHERE id = ?',
        [toStoreId],
        (err, toStore) => {
          if (err || !toStore) {
            return res.status(404).json({ error: 'Recipient store not found' });
          }

          // Create transfer transaction
          db.run(
            `INSERT INTO transactions (store_id, type, amount, description, status)
             VALUES (?, ?, ?, ?, ?)`,
            [fromStore.id, 'transfer_out', amount, description || 'Transfer out', 'completed'],
            function(err) {
              if (err) {
                return res.status(500).json({ error: 'Failed to create transfer' });
              }

              // Create receive transaction for recipient
              db.run(
                `INSERT INTO transactions (store_id, type, amount, description, status)
                 VALUES (?, ?, ?, ?, ?)`,
                [toStoreId, 'transfer_in', amount, description || 'Transfer in', 'completed'],
                (err) => {
                  if (err) {
                    return res.status(500).json({ error: 'Failed to record transfer' });
                  }

                  // Update balances
                  db.run(
                    'UPDATE stores SET balance = balance - ? WHERE id = ?',
                    [amount, fromStore.id],
                    (err1) => {
                      db.run(
                        'UPDATE stores SET balance = balance + ? WHERE id = ?',
                        [amount, toStoreId],
                        (err2) => {
                          if (err1 || err2) {
                            return res.status(500).json({ error: 'Failed to update balances' });
                          }

                          res.json({
                            message: 'Transfer successful',
                            transaction: {
                              id: this.lastID,
                              type: 'transfer',
                              toStoreId,
                              amount,
                              description: description || 'Transfer',
                              status: 'completed'
                            }
                          });
                        }
                      );
                    }
                  );
                }
              );
            }
          );
        }
      );
    }
  );
});

module.exports = router;
