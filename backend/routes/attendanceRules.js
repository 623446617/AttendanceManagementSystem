const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const list = req.db.prepare('SELECT * FROM attendance_rules ORDER BY id').all();
  res.json({ success: true, data: list });
});

router.get('/default', auth, (req, res) => {
  const rule = req.db.prepare('SELECT * FROM attendance_rules WHERE is_default = 1').get();
  res.json({ success: true, data: rule });
});

router.get('/:id', auth, (req, res) => {
  const rule = req.db.prepare('SELECT * FROM attendance_rules WHERE id = ?').get(req.params.id);
  if (!rule) {
    return res.status(404).json({ success: false, message: '规则不存在' });
  }
  res.json({ success: true, data: rule });
});

router.post('/', auth, isAdmin, (req, res) => {
  const { name, workStartTime, workEndTime, lateThreshold, earlyLeaveThreshold, absentThreshold, workDays, isDefault } = req.body;
  
  if (isDefault) {
    req.db.prepare('UPDATE attendance_rules SET is_default = 0').run();
  }
  
  const result = req.db.prepare(`
    INSERT INTO attendance_rules (name, work_start_time, work_end_time, late_threshold, early_leave_threshold, absent_threshold, work_days, is_default)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, workStartTime, workEndTime, lateThreshold, earlyLeaveThreshold, absentThreshold, workDays, isDefault ? 1 : 0);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
});

router.put('/:id', auth, isAdmin, (req, res) => {
  const { name, workStartTime, workEndTime, lateThreshold, earlyLeaveThreshold, absentThreshold, workDays, isDefault } = req.body;
  
  if (isDefault) {
    req.db.prepare('UPDATE attendance_rules SET is_default = 0').run();
  }
  
  req.db.prepare(`
    UPDATE attendance_rules SET name = ?, work_start_time = ?, work_end_time = ?, late_threshold = ?, early_leave_threshold = ?, absent_threshold = ?, work_days = ?, is_default = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, workStartTime, workEndTime, lateThreshold, earlyLeaveThreshold, absentThreshold, workDays, isDefault ? 1 : 0, req.params.id);
  
  res.json({ success: true, message: '更新成功' });
});

router.delete('/:id', auth, isAdmin, (req, res) => {
  const rule = req.db.prepare('SELECT * FROM attendance_rules WHERE id = ?').get(req.params.id);
  if (rule?.is_default) {
    return res.status(400).json({ success: false, message: '不能删除默认规则' });
  }
  
  req.db.prepare('DELETE FROM attendance_rules WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

module.exports = router;
