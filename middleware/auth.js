const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'secret', (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.userId = decoded.id;
    req.email = decoded.email;
    next();
  });
};

const verifyApiKey = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const secretKey = req.headers['x-secret-key'];

  if (!apiKey || !secretKey) {
    return res.status(401).json({ error: 'Missing API key or secret key' });
  }

  req.apiKey = apiKey;
  req.secretKey = secretKey;
  next();
};

module.exports = {
  verifyToken,
  verifyApiKey
};
