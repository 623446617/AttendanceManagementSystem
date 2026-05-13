const express = require('express');
const router = express.Router();
const { auth, isAdmin, hasPermission } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { page = 1, pageSize = 10, keyword, departmentId, status } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT e.*, d.name as department_name FROM employees e LEFT JOIN departments d ON e.department_id = d.id WHERE 1=1`;
  const params = [];
  
  if (keyword) {
    sql += ' AND (e.name LIKE ? OR e.employee_no LIKE ? OR e.phone LIKE ?)';
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(parseInt(departmentId));
  }
  if (status !== undefined && status !== '') {
    sql += ' AND e.status = ?';
    params.push(parseInt(status));
  }
  
  const countSql = sql.replace('SELECT e.*, d.name as department_name', 'SELECT COUNT(*) as total');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY e.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.get('/:id', auth, (req, res) => {
  const employee = req.db.prepare(`
    SELECT e.*, d.name as department_name 
    FROM employees e 
    LEFT JOIN departments d ON e.department_id = d.id 
    WHERE e.id = ?
  `).get(req.params.id);
  
  if (!employee) {
    return res.status(404).json({ success: false, message: '员工不存在' });
  }
  res.json({ success: true, data: employee });
});

router.post('/', auth, isAdmin, (req, res) => {
  const { userId, departmentId, employeeNo, name, gender, birthDate, idCard, phone, email, address, position, hireDate, status } = req.body;
  
  const existEmployee = req.db.prepare('SELECT id FROM employees WHERE employee_no = ?').get(employeeNo);
  if (existEmployee) {
    return res.status(400).json({ success: false, message: '工号已存在' });
  }
  
  const result = req.db.prepare(`
    INSERT INTO employees (user_id, department_id, employee_no, name, gender, birth_date, id_card, phone, email, address, position, hire_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(userId || null, departmentId, employeeNo, name, gender, birthDate, idCard, phone, email, address, position, hireDate, status ?? 1);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
});

router.put('/:id', auth, isAdmin, (req, res) => {
  const { departmentId, employeeNo, name, gender, birthDate, idCard, phone, email, address, position, hireDate, leaveDate, status } = req.body;
  
  const existEmployee = req.db.prepare('SELECT id FROM employees WHERE employee_no = ? AND id != ?').get(employeeNo, req.params.id);
  if (existEmployee) {
    return res.status(400).json({ success: false, message: '工号已存在' });
  }
  
  req.db.prepare(`
    UPDATE employees SET department_id = ?, employee_no = ?, name = ?, gender = ?, birth_date = ?, id_card = ?, phone = ?, email = ?, address = ?, position = ?, hire_date = ?, leave_date = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(departmentId, employeeNo, name, gender, birthDate, idCard, phone, email, address, position, hireDate, leaveDate, status, req.params.id);
  
  res.json({ success: true, message: '更新成功' });
});

router.delete('/:id', auth, isAdmin, (req, res) => {
  req.db.prepare('DELETE FROM employees WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

module.exports = router;
