const express = require('express');
const router = express.Router();
const moment = require('moment');
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { page = 1, pageSize = 10, employeeId, status, leaveType } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT la.*, e.name as employee_name, e.employee_no, d.name as department_name,
    approver.real_name as approver_name
    FROM leave_applications la 
    LEFT JOIN employees e ON la.employee_id = e.id 
    LEFT JOIN departments d ON e.department_id = d.id 
    LEFT JOIN users approver ON la.approver_id = approver.id
    WHERE 1=1`;
  const params = [];
  
  if (employeeId) {
    sql += ' AND la.employee_id = ?';
    params.push(parseInt(employeeId));
  } else if (req.user.role !== 'admin') {
    sql += ' AND la.employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (status) {
    sql += ' AND la.status = ?';
    params.push(status);
  }
  if (leaveType) {
    sql += ' AND la.leave_type = ?';
    params.push(leaveType);
  }
  
  const countSql = sql.replace(/SELECT la\.\*.*WHERE/, 'SELECT COUNT(*) as total FROM leave_applications la WHERE');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY la.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.get('/:id', auth, (req, res) => {
  const leave = req.db.prepare(`
    SELECT la.*, e.name as employee_name, e.employee_no 
    FROM leave_applications la 
    LEFT JOIN employees e ON la.employee_id = e.id 
    WHERE la.id = ?
  `).get(req.params.id);
  
  if (!leave) {
    return res.status(404).json({ success: false, message: '请假记录不存在' });
  }
  res.json({ success: true, data: leave });
});

router.post('/', auth, (req, res) => {
  const { leaveType, startDate, endDate, days, reason } = req.body;
  const employeeId = req.user.employeeId;
  
  if (!employeeId) {
    return res.status(400).json({ success: false, message: '未关联员工信息' });
  }
  
  const result = req.db.prepare(`
    INSERT INTO leave_applications (employee_id, leave_type, start_date, end_date, days, reason, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `).run(employeeId, leaveType, startDate, endDate, days, reason);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '请假申请已提交' });
});

router.post('/:id/approve', auth, (req, res) => {
  const { status, remark } = req.body;
  
  const leave = req.db.prepare('SELECT * FROM leave_applications WHERE id = ?').get(req.params.id);
  if (!leave) {
    return res.status(404).json({ success: false, message: '请假记录不存在' });
  }
  
  req.db.prepare(`
    UPDATE leave_applications 
    SET status = ?, approver_id = ?, approve_time = CURRENT_TIMESTAMP, approve_remark = ?
    WHERE id = ?
  `).run(status, req.user.id, remark, req.params.id);
  
  res.json({ success: true, message: '审批成功' });
});

router.delete('/:id', auth, (req, res) => {
  const leave = req.db.prepare('SELECT * FROM leave_applications WHERE id = ?').get(req.params.id);
  
  if (!leave) {
    return res.status(404).json({ success: false, message: '请假记录不存在' });
  }
  
  if (leave.status !== 'pending') {
    return res.status(400).json({ success: false, message: '只能撤销待审批的申请' });
  }
  
  if (req.user.role !== 'admin' && leave.employee_id !== req.user.employeeId) {
    return res.status(403).json({ success: false, message: '无权限' });
  }
  
  req.db.prepare('DELETE FROM leave_applications WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '撤销成功' });
});

module.exports = router;
