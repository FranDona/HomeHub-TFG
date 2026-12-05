require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const authRoutes = require('./routes/authRoutes');
const groupRoutes = require('./routes/groupRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: 'homehub.sid',
    secret: process.env.SESSION_SECRET || 'clave_temporal_desarrollo_homehub',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 // 24 horas
    }
  })
);

app.use(express.static(path.join(__dirname, '../client')));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Servidor de HomeHub funcionando' });
});

app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);

app.listen(PORT, () => {
  console.log(`Servidor HomeHub escuchando en http://localhost:${PORT}`);
});