require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares básicos
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../client')));

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Servidor de HomeHub funcionando' });
});

app.listen(PORT, () => {
  console.log(`Servidor HomeHub escuchando en http://localhost:${PORT}`);
});