const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { auth, isAdmin } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'attendance-system-secret-key';

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }
  
  const user = req.db.prepare('SELECT * FROM users WHERE username = ? AND status = 1').get(username);
  
  if (!user) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }
  
  const isMatch = bcrypt.compareSync(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }
  
  const employee = req.db.prepare('SELECT * FROM employees WHERE user_id = ?').get(user.id);
  
  const token = jwt.sign(
    { 
      id: user.id, 
      username: user.username, 
      role: user.role,
      permissions: user.permissions,
      employeeId: employee?.id
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        realName: user.real_name,
        role: user.role,
        permissions: user.permissions,
        employeeId: employee?.id
      }
    }
  });
});

router.post('/logout', auth, (req, res) => {
  res.json({ success: true, message: '退出成功' });
});

router.get('/info', auth, (req, res) => {
  const user = req.db.prepare('SELECT id, username, real_name, role, permissions FROM users WHERE id = ?').get(req.user.id);
  const employee = req.db.prepare('SELECT * FROM employees WHERE user_id = ?').get(user.id);
  
  res.json({
    success: true,
    data: {
      ...user,
      employee
    }
  });
});

router.post('/change-password', auth, (req, res) => {
  const { oldPassword, newPassword } = req.body;
  
  const user = req.db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  
  if (!bcrypt.compareSync(oldPassword, user.password)) {
    return res.status(400).json({ success: false, message: '原密码错误' });
  }
  
  const hashedPassword = bcrypt.hashSync(newPassword, 10);
  req.db.prepare('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(hashedPassword, req.user.id);
  
  res.json({ success: true, message: '密码修改成功' });
});

module.exports = router;
