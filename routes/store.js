const express = require('express');
const { verifyToken } = require('../middleware/auth');
const db = require('../config/database');
const crypto = require('crypto');

const router = express.Router();

// Generate unique API Key and Secret Key
const generateKeys = () => {
  const apiKey = 'pk_' + crypto.randomBytes(16).toString('hex');
  const secretKey = 'sk_' + crypto.randomBytes(16).toString('hex');
  return { apiKey, secretKey };
};

// Setup Store - POST /api/store/setup
router.post('/setup', verifyToken, (req, res) => {
  const { store_name, api_key, secret_key } = req.body;

  if (!store_name || !api_key || !secret_key) {
    return res.status(400).json({ error: 'Store name, API key, and secret key required' });
  }

  db.run(
    'INSERT INTO stores (user_id, store_name, api_key, secret_key) VALUES (?, ?, ?, ?)',
    [req.userId, store_name, api_key, secret_key],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Failed to setup store', details: err.message });
      }

      res.status(201).json({
        message: 'Store setup successfully',
        store: {
          id: this.lastID,
          store_name,
          api_key,
          secret_key,
          balance: 0
        }
      });
    }
  );
});

// Get Store Info - GET /api/store/info
router.get('/info', verifyToken, (req, res) => {
  db.get(
    'SELECT id, store_name, api_key, secret_key, balance, created_at FROM stores WHERE user_id = ?',
    [req.userId],
    (err, store) => {
      if (err || !store) {
        return res.status(404).json({ error: 'Store not found' });
      }

      res.json({
        store
      });
    }
  );
});

// Update Store Balance (internal use)
const updateBalance = (storeId, amount) => {
  return new Promise((resolve, reject) => {
    db.run(
      'UPDATE stores SET balance = balance + ? WHERE id = ?',
      [amount, storeId],
      function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      }
    );
  });
};

// Get Store by API Key and Secret Key
const getStoreByKeys = (apiKey, secretKey) => {
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT id, store_name, balance FROM stores WHERE api_key = ? AND secret_key = ?',
      [apiKey, secretKey],
      (err, store) => {
        if (err) reject(err);
        else resolve(store);
      }
    );
  });
};

module.exports = router;
module.exports.updateBalance = updateBalance;
module.exports.getStoreByKeys = getStoreByKeys;
