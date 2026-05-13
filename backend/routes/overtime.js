const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { page = 1, pageSize = 10, employeeId, status } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT oa.*, e.name as employee_name, e.employee_no, d.name as department_name,
    approver.real_name as approver_name
    FROM overtime_applications oa 
    LEFT JOIN employees e ON oa.employee_id = e.id 
    LEFT JOIN departments d ON e.department_id = d.id 
    LEFT JOIN users approver ON oa.approver_id = approver.id
    WHERE 1=1`;
  const params = [];
  
  if (employeeId) {
    sql += ' AND oa.employee_id = ?';
    params.push(parseInt(employeeId));
  } else if (req.user.role !== 'admin') {
    sql += ' AND oa.employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (status) {
    sql += ' AND oa.status = ?';
    params.push(status);
  }
  
  const countSql = sql.replace(/SELECT oa\.\*.*WHERE/, 'SELECT COUNT(*) as total FROM overtime_applications oa WHERE');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY oa.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.get('/:id', auth, (req, res) => {
  const overtime = req.db.prepare(`
    SELECT oa.*, e.name as employee_name, e.employee_no 
    FROM overtime_applications oa 
    LEFT JOIN employees e ON oa.employee_id = e.id 
    WHERE oa.id = ?
  `).get(req.params.id);
  
  if (!overtime) {
    return res.status(404).json({ success: false, message: '加班记录不存在' });
  }
  res.json({ success: true, data: overtime });
});

router.post('/', auth, (req, res) => {
  const { startTime, endTime, hours, reason } = req.body;
  const employeeId = req.user.employeeId;
  
  if (!employeeId) {
    return res.status(400).json({ success: false, message: '未关联员工信息' });
  }
  
  const result = req.db.prepare(`
    INSERT INTO overtime_applications (employee_id, start_time, end_time, hours, reason, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `).run(employeeId, startTime, endTime, hours, reason);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '加班申请已提交' });
});

router.post('/:id/approve', auth, (req, res) => {
  const { status, remark } = req.body;
  
  const overtime = req.db.prepare('SELECT * FROM overtime_applications WHERE id = ?').get(req.params.id);
  if (!overtime) {
    return res.status(404).json({ success: false, message: '加班记录不存在' });
  }
  
  req.db.prepare(`
    UPDATE overtime_applications 
    SET status = ?, approver_id = ?, approve_time = CURRENT_TIMESTAMP, approve_remark = ?
    WHERE id = ?
  `).run(status, req.user.id, remark, req.params.id);
  
  res.json({ success: true, message: '审批成功' });
});

router.delete('/:id', auth, (req, res) => {
  const overtime = req.db.prepare('SELECT * FROM overtime_applications WHERE id = ?').get(req.params.id);
  
  if (!overtime) {
    return res.status(404).json({ success: false, message: '加班记录不存在' });
  }
  
  if (overtime.status !== 'pending') {
    return res.status(400).json({ success: false, message: '只能撤销待审批的申请' });
  }
  
  if (req.user.role !== 'admin' && overtime.employee_id !== req.user.employeeId) {
    return res.status(403).json({ success: false, message: '无权限' });
  }
  
  req.db.prepare('DELETE FROM overtime_applications WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '撤销成功' });
});

module.exports = router;
