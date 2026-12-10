const db = require('../config/db');
const columns = 'id, title, completed, created_at AS createdAt, updated_at AS updatedAt';
const normalize = (row) => row ? { ...row, completed: Boolean(row.completed) } : null;

const Task = {
  async findAll() {
    const [rows] = await db.execute(`SELECT ${columns} FROM tasks ORDER BY created_at DESC`);
    return rows.map(normalize);
  },
  async findById(id) {
    const [rows] = await db.execute(`SELECT ${columns} FROM tasks WHERE id = ?`, [id]);
    return normalize(rows[0]);
  },
  async create(title) {
    const [result] = await db.execute('INSERT INTO tasks (title) VALUES (?)', [title]);
    return this.findById(result.insertId);
  },
  async update(id, fields) {
    const sets = [];
    const values = [];
    if (fields.title !== undefined) { sets.push('title = ?'); values.push(fields.title); }
    if (fields.completed !== undefined) { sets.push('completed = ?'); values.push(fields.completed); }
    if (!sets.length) return this.findById(id);
    values.push(id);
    await db.execute(
      `UPDATE tasks SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );
    return this.findById(id);
  },
  async delete(id) {
    const [result] = await db.execute('DELETE FROM tasks WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
};
module.exports = Task;
