const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { auth, isAdmin, hasPermission } = require('../middleware/auth');

router.get('/', auth, isAdmin, (req, res) => {
  const { page = 1, pageSize = 10, keyword, role, status } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = 'SELECT u.id, u.username, u.real_name, u.role, u.permissions, u.status, u.created_at, e.name as employee_name FROM users u LEFT JOIN employees e ON u.id = e.user_id WHERE 1=1';
  const params = [];
  
  if (keyword) {
    sql += ' AND (u.username LIKE ? OR u.real_name LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  if (role) {
    sql += ' AND u.role = ?';
    params.push(role);
  }
  if (status !== undefined && status !== '') {
    sql += ' AND u.status = ?';
    params.push(parseInt(status));
  }
  
  const countSql = sql.replace('SELECT u.id, u.username, u.real_name, u.role, u.permissions, u.status, u.created_at, e.name as employee_name', 'SELECT COUNT(*) as total');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.get('/:id', auth, (req, res) => {
  const user = req.db.prepare('SELECT id, username, real_name, role, permissions, status, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }
  res.json({ success: true, data: user });
});

router.post('/', auth, isAdmin, (req, res) => {
  const { username, password, realName, role, permissions, status } = req.body;
  
  const existUser = req.db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existUser) {
    return res.status(400).json({ success: false, message: '用户名已存在' });
  }
  
  const hashedPassword = bcrypt.hashSync(password || '123456', 10);
  
  const result = req.db.prepare(`
    INSERT INTO users (username, password, real_name, role, permissions, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(username, hashedPassword, realName, role || 'employee', permissions || '', status ?? 1);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
});

router.put('/:id', auth, isAdmin, (req, res) => {
  const { realName, role, permissions, status } = req.body;
  
  req.db.prepare(`
    UPDATE users SET real_name = ?, role = ?, permissions = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(realName, role, permissions, status, req.params.id);
  
  res.json({ success: true, message: '更新成功' });
});

router.delete('/:id', auth, isAdmin, (req, res) => {
  if (parseInt(req.params.id) === req.user.id) {
    return res.status(400).json({ success: false, message: '不能删除自己' });
  }
  
  req.db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

router.post('/:id/reset-password', auth, isAdmin, (req, res) => {
  const { password } = req.body;
  const hashedPassword = bcrypt.hashSync(password || '123456', 10);
  
  req.db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hashedPassword, req.params.id);
  
  res.json({ success: true, message: '密码重置成功' });
});

module.exports = router;
