require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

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

app.listen(PORT, () => {
  console.log(`Servidor HomeHub escuchando en http://localhost:${PORT}`);
});

// ZONA DE PRUEBAS PARA CONEXIÓN A LA BASE DE DATOS Y RUTAS PRIVADAS
const pool = require('./config/db');

app.get('/api/db-test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW() AS hora_servidor');
    res.json({ ok: true, db: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: 'Error conectando a PostgreSQL' });
  }
});

const { isAuthenticated } = require('./middleware/authMiddleware');

app.get('/api/privado-test', isAuthenticated, (req, res) => {
  res.json({ ok: true, message: '¡Tienes sesión iniciada!' });
});