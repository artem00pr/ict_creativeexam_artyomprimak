const db = require('../db');

module.exports = {
  async getAll() {
    const res = await db.query('SELECT * FROM roles ORDER BY id');
    return res.rows;
  },

  async create(role) {
    await db.query(
      'INSERT INTO roles VALUES ($1,$2,$3,$4)',
      [role.id, role.name, role.description, role.level]
    );
  },

  async update(id, role) {
    await db.query(
      'UPDATE roles SET name=$1, description=$2, level=$3 WHERE id=$4',
      [role.name, role.description, role.level, id]
    );
  },

  async delete(id) {
    await db.query('DELETE FROM roles WHERE id=$1', [id]);
  }
};
