const bcrypt = require('bcrypt');
const pool = require('../config/db');

const SALT_ROUNDS = 10;

// POST /api/auth/register
async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        ok: false,
        message: 'Nombre, correo electrónico y contraseña son obligatorios.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (password.length < 6) {
      return res.status(400).json({
        ok: false,
        message: 'La contraseña debe tener al menos 6 caracteres.'
      });
    }

    // Comprobar si ya existe el correo
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        ok: false,
        message: 'Ya existe una cuenta registrada con ese correo electrónico.'
      });
    }

    // Cifrar contraseña
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Insertar usuario
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [trimmedName, normalizedEmail, passwordHash]
    );

    const user = result.rows[0];

    // Iniciar sesión automáticamente tras registrarse
    req.session.userId = user.id;
    req.session.userName = user.name;
    req.session.userEmail = user.email;

    return res.status(201).json({
      ok: true,
      message: 'Usuario registrado correctamente.',
      user
    });
  } catch (err) {
    console.error('Error en register:', err);
    return res.status(500).json({
      ok: false,
      message: 'Error interno del servidor al registrar el usuario.'
    });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        message: 'Debes indicar correo electrónico y contraseña.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const result = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales incorrectas.'
      });
    }

    const user = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({
        ok: false,
        message: 'Credenciales incorrectas.'
      });
    }

    req.session.userId = user.id;
    req.session.userName = user.name;
    req.session.userEmail = user.email;

    return res.status(200).json({
      ok: true,
      message: 'Sesión iniciada correctamente.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (err) {
    console.error('Error en login:', err);
    return res.status(500).json({
      ok: false,
      message: 'Error interno del servidor al iniciar sesión.'
    });
  }
}

// POST /api/auth/logout
function logout(req, res) {
  if (!req.session) {
    return res.status(200).json({ ok: true, message: 'Sesión cerrada.' });
  }

  req.session.destroy((err) => {
    if (err) {
      console.error('Error al destruir la sesión:', err);
      return res.status(500).json({
        ok: false,
        message: 'No se pudo cerrar la sesión.'
      });
    }

    res.clearCookie('homehub.sid');
    return res.status(200).json({
      ok: true,
      message: 'Sesión cerrada correctamente.'
    });
  });
}

// GET /api/auth/me
async function me(req, res) {
  try {
    const result = await pool.query(
      'SELECT id, name, email, created_at FROM users WHERE id = $1',
      [req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        message: 'Usuario no encontrado.'
      });
    }

    return res.status(200).json({
      ok: true,
      user: result.rows[0]
    });
  } catch (err) {
    console.error('Error en me:', err);
    return res.status(500).json({
      ok: false,
      message: 'Error al obtener los datos del usuario.'
    });
  }
}

module.exports = {
  register,
  login,
  logout,
  me
};