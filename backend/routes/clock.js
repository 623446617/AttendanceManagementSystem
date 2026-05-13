const express = require('express');
const router = express.Router();
const moment = require('moment');
const { auth } = require('../middleware/auth');

router.post('/clock', auth, (req, res) => {
  const { type, location, remark } = req.body;
  const employeeId = req.user.employeeId;
  
  if (!employeeId) {
    return res.status(400).json({ success: false, message: '未关联员工信息' });
  }
  
  const now = moment();
  const clockDate = now.format('YYYY-MM-DD');
  const clockTime = now.format('YYYY-MM-DD HH:mm:ss');
  
  const existRecord = req.db.prepare(`
    SELECT * FROM clock_records 
    WHERE employee_id = ? AND clock_date = ? AND type = ?
  `).get(employeeId, clockDate, type);
  
  if (existRecord) {
    return res.status(400).json({ success: false, message: '今日已打过卡' });
  }
  
  const rule = req.db.prepare('SELECT * FROM attendance_rules WHERE is_default = 1').get();
  let status = 'normal';
  
  if (rule) {
    const clockMoment = moment(clockTime, 'YYYY-MM-DD HH:mm:ss');
    if (type === 'in') {
      const workStart = moment(`${clockDate} ${rule.work_start_time}`, 'YYYY-MM-DD HH:mm');
      if (clockMoment.isAfter(workStart)) {
        status = 'late';
      }
    } else if (type === 'out') {
      const workEnd = moment(`${clockDate} ${rule.work_end_time}`, 'YYYY-MM-DD HH:mm');
      if (clockMoment.isBefore(workEnd)) {
        status = 'early';
      }
    }
  }
  
  const result = req.db.prepare(`
    INSERT INTO clock_records (employee_id, clock_date, clock_time, type, location, remark, status, ip_address)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(employeeId, clockDate, clockTime, type, location, remark, status, req.ip);
  
  res.json({ 
    success: true, 
    data: { 
      id: result.lastInsertRowid,
      clockTime,
      status
    }, 
    message: '打卡成功' 
  });
});

router.get('/today', auth, (req, res) => {
  const employeeId = req.user.employeeId;
  const today = moment().format('YYYY-MM-DD');
  
  const records = req.db.prepare(`
    SELECT * FROM clock_records 
    WHERE employee_id = ? AND clock_date = ?
    ORDER BY clock_time
  `).all(employeeId, today);
  
  res.json({ success: true, data: records });
});

router.get('/records', auth, (req, res) => {
  const { page = 1, pageSize = 10, employeeId, startDate, endDate, type } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT cr.*, e.name as employee_name, e.employee_no, d.name as department_name 
    FROM clock_records cr 
    LEFT JOIN employees e ON cr.employee_id = e.id 
    LEFT JOIN departments d ON e.department_id = d.id 
    WHERE 1=1`;
  const params = [];
  
  if (employeeId) {
    sql += ' AND cr.employee_id = ?';
    params.push(parseInt(employeeId));
  } else if (req.user.role !== 'admin') {
    sql += ' AND cr.employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (startDate) {
    sql += ' AND cr.clock_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND cr.clock_date <= ?';
    params.push(endDate);
  }
  if (type) {
    sql += ' AND cr.type = ?';
    params.push(type);
  }
  
  const countSql = sql.replace(/SELECT cr\.\*, e\.name as employee_name, e\.employee_no, d\.name as department_name/, 'SELECT COUNT(*) as total');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY cr.clock_time DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.post('/supplement', auth, (req, res) => {
  const { clockDate, clockTime, type, reason } = req.body;
  const employeeId = req.user.employeeId;
  
  if (!employeeId) {
    return res.status(400).json({ success: false, message: '未关联员工信息' });
  }
  
  const result = req.db.prepare(`
    INSERT INTO supplement_applications (employee_id, clock_date, clock_time, type, reason, status)
    VALUES (?, ?, ?, ?, ?, 'pending')
  `).run(employeeId, clockDate, clockTime, type, reason);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '补卡申请已提交' });
});

router.get('/supplement', auth, (req, res) => {
  const { page = 1, pageSize = 10, status } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT sa.*, e.name as employee_name, e.employee_no 
    FROM supplement_applications sa 
    LEFT JOIN employees e ON sa.employee_id = e.id 
    WHERE 1=1`;
  const params = [];
  
  if (req.user.role !== 'admin') {
    sql += ' AND sa.employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (status) {
    sql += ' AND sa.status = ?';
    params.push(status);
  }
  
  const countSql = sql.replace(/SELECT sa\.\*, e\.name as employee_name, e\.employee_no/, 'SELECT COUNT(*) as total');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY sa.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.post('/supplement/:id/approve', auth, (req, res) => {
  const { status, remark } = req.body;
  
  req.db.prepare(`
    UPDATE supplement_applications 
    SET status = ?, approver_id = ?, approve_time = CURRENT_TIMESTAMP, approve_remark = ?
    WHERE id = ?
  `).run(status, req.user.id, remark, req.params.id);
  
  if (status === 'approved') {
    const supplement = req.db.prepare('SELECT * FROM supplement_applications WHERE id = ?').get(req.params.id);
    const clockTime = `${supplement.clock_date} ${supplement.clock_time}`;
    
    req.db.prepare(`
      INSERT INTO clock_records (employee_id, clock_date, clock_time, type, remark, status)
      VALUES (?, ?, ?, ?, '补卡', 'supplement')
    `).run(supplement.employee_id, supplement.clock_date, clockTime, supplement.type);
  }
  
  res.json({ success: true, message: '审批成功' });
});

module.exports = router;
