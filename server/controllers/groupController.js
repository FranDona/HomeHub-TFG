const crypto = require('crypto');
const pool = require('../config/db');

function generateInviteCode() {
  return 'CASA-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

// POST /api/groups
async function createGroup(req, res) {
  const client = await pool.connect();

  try {
    const userId = req.session.userId;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        ok: false,
        message: 'El nombre del grupo es obligatorio.'
      });
    }

    const trimmedName = name.trim();

    // MVP: comprobar si el usuario ya pertenece a algún grupo
    const existingMembership = await client.query(
      'SELECT id, group_id FROM group_members WHERE user_id = $1 LIMIT 1',
      [userId]
    );

    if (existingMembership.rows.length > 0) {
      return res.status(409).json({
        ok: false,
        message: 'Ya perteneces a un grupo doméstico.'
      });
    }

    await client.query('BEGIN');

    // Generar código único de invitación
    let inviteCode = generateInviteCode();
    let codeExists = true;
    while (codeExists) {
      const checkCode = await client.query(
        'SELECT id FROM groups WHERE invite_code = $1',
        [inviteCode]
      );
      if (checkCode.rows.length === 0) {
        codeExists = false;
      } else {
        inviteCode = generateInviteCode();
      }
    }

    const groupResult = await client.query(
      `INSERT INTO groups (name, invite_code, created_by)
       VALUES ($1, $2, $3)
       RETURNING id, name, invite_code, created_by, created_at`,
      [trimmedName, inviteCode, userId]
    );

    const group = groupResult.rows[0];

    await client.query(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'admin')`,
      [group.id, userId]
    );

    await client.query('COMMIT');

    return res.status(201).json({
      ok: true,
      message: 'Grupo creado correctamente.',
      group
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error en createGroup:', err);
    return res.status(500).json({
      ok: false,
      message: 'Error interno del servidor al crear el grupo.'
    });
  } finally {
    client.release();
  }
}

// POST /api/groups/join
async function joinGroup(req, res) {
  try {
    const userId = req.session.userId;
    const { inviteCode } = req.body;

    if (!inviteCode || !inviteCode.trim()) {
      return res.status(400).json({
        ok: false,
        message: 'Debes indicar un código de invitación.'
      });
    }

    const normalizedCode = inviteCode.trim().toUpperCase();

    // MVP: comprobar si ya tiene grupo
    const existingMembership = await pool.query(
      'SELECT id FROM group_members WHERE user_id = $1 LIMIT 1',
      [userId]
    );

    if (existingMembership.rows.length > 0) {
      return res.status(409).json({
        ok: false,
        message: 'Ya perteneces a un grupo doméstico.'
      });
    }

    const groupResult = await pool.query(
      'SELECT id, name, invite_code, created_by, created_at FROM groups WHERE invite_code = $1',
      [normalizedCode]
    );

    if (groupResult.rows.length === 0) {
      return res.status(404).json({
        ok: false,
        message: 'No existe ningún grupo con ese código de invitación.'
      });
    }

    const group = groupResult.rows[0];

    await pool.query(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'member')`,
      [group.id, userId]
    );

    return res.status(200).json({
      ok: true,
      message: 'Te has unido al grupo correctamente.',
      group
    });
  } catch (err) {
    console.error('Error en joinGroup:', err);
    return res.status(500).json({
      ok: false,
      message: 'Error interno del servidor al unirse al grupo.'
    });
  }
}

// GET /api/groups/my-group
async function getMyGroup(req, res) {
  try {
    const userId = req.session.userId;

    const membershipResult = await pool.query(
      `SELECT g.id, g.name, g.invite_code, g.created_by, g.created_at, gm.role
       FROM group_members gm
       INNER JOIN groups g ON g.id = gm.group_id
       WHERE gm.user_id = $1
       LIMIT 1`,
      [userId]
    );

    if (membershipResult.rows.length === 0) {
      return res.status(200).json({
        ok: true,
        group: null,
        members: []
      });
    }

    const group = membershipResult.rows[0];

    const membersResult = await pool.query(
      `SELECT u.id, u.name, u.email, gm.role, gm.joined_at
       FROM group_members gm
       INNER JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = $1
       ORDER BY gm.joined_at ASC`,
      [group.id]
    );

    return res.status(200).json({
      ok: true,
      group,
      members: membersResult.rows
    });
  } catch (err) {
    console.error('Error en getMyGroup:', err);
    return res.status(500).json({
      ok: false,
      message: 'Error al consultar el grupo del usuario.'
    });
  }
}

module.exports = {
  createGroup,
  joinGroup,
  getMyGroup
};