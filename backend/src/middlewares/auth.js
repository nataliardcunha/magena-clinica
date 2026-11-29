const jwt = require('jsonwebtoken');

function autenticarToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ erro: 'Token não fornecido. Faça login.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, usuario) => {
    if (err) {
      return res.status(403).json({ erro: 'Token inválido ou expirado.' });
    }
    req.usuario = usuario; // Guarda { id, tipo, nome }
    next();
  });
}

function apenasAdmin(req, res, next) {
  if (req.usuario.tipo !== 'ADMIN') {
    return res.status(403).json({ erro: 'Acesso restrito aos administradores.' });
  }
  next();
}

module.exports = { autenticarToken, apenasAdmin };