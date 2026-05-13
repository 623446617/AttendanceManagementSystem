const express = require('express');
const router = express.Router();
const moment = require('moment');
const { auth, isAdmin } = require('../middleware/auth');

router.get('/overview', auth, (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate || moment().startOf('month').format('YYYY-MM-DD');
  const end = endDate || moment().endOf('month').format('YYYY-MM-DD');
  
  const totalEmployees = req.db.prepare('SELECT COUNT(*) as count FROM employees WHERE status = 1').get().count;
  
  const attendanceStats = req.db.prepare(`
    SELECT 
      COUNT(DISTINCT employee_id) as attended_count,
      SUM(is_late) as late_count,
      SUM(is_early_leave) as early_leave_count,
      SUM(is_absent) as absent_count
    FROM attendance_records 
    WHERE record_date >= ? AND record_date <= ?
  `).get(start, end);
  
  const leaveStats = req.db.prepare(`
    SELECT 
      COUNT(*) as leave_count,
      SUM(days) as leave_days
    FROM leave_applications 
    WHERE status = 'approved' 
    AND start_date >= ? AND end_date <= ?
  `).get(`${start} 00:00:00`, `${end} 23:59:59`);
  
  const overtimeStats = req.db.prepare(`
    SELECT SUM(hours) as total_hours
    FROM overtime_applications 
    WHERE status = 'approved' 
    AND start_time >= ? AND end_time <= ?
  `).get(`${start} 00:00:00`, `${end} 23:59:59`);
  
  res.json({
    success: true,
    data: {
      totalEmployees,
      ...attendanceStats,
      leaveCount: leaveStats?.leave_count || 0,
      leaveDays: leaveStats?.leave_days || 0,
      overtimeHours: overtimeStats?.total_hours || 0
    }
  });
});

router.get('/chart/daily', auth, (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate || moment().subtract(7, 'days').format('YYYY-MM-DD');
  const end = endDate || moment().format('YYYY-MM-DD');
  
  const records = req.db.prepare(`
    SELECT 
      record_date,
      COUNT(*) as total_count,
      SUM(is_late) as late_count,
      SUM(is_early_leave) as early_leave_count,
      SUM(is_absent) as absent_count
    FROM attendance_records 
    WHERE record_date >= ? AND record_date <= ?
    GROUP BY record_date
    ORDER BY record_date
  `).all(start, end);
  
  res.json({ success: true, data: records });
});

router.get('/chart/department', auth, (req, res) => {
  const { startDate, endDate } = req.query;
  
  const start = startDate || moment().startOf('month').format('YYYY-MM-DD');
  const end = endDate || moment().endOf('month').format('YYYY-MM-DD');
  
  const records = req.db.prepare(`
    SELECT 
      d.name as department_name,
      COUNT(*) as total_count,
      SUM(ar.is_late) as late_count,
      SUM(ar.is_early_leave) as early_leave_count,
      SUM(ar.is_absent) as absent_count
    FROM attendance_records ar
    LEFT JOIN employees e ON ar.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE ar.record_date >= ? AND ar.record_date <= ?
    GROUP BY d.id
    ORDER BY total_count DESC
  `).all(start, end);
  
  res.json({ success: true, data: records });
});

router.get('/chart/employee', auth, (req, res) => {
  const { startDate, endDate, departmentId } = req.query;
  
  const start = startDate || moment().startOf('month').format('YYYY-MM-DD');
  const end = endDate || moment().endOf('month').format('YYYY-MM-DD');
  
  let sql = `
    SELECT 
      e.name as employee_name,
      e.employee_no,
      COUNT(*) as total_count,
      SUM(ar.is_late) as late_count,
      SUM(ar.is_early_leave) as early_leave_count,
      SUM(ar.is_absent) as absent_count
    FROM attendance_records ar
    LEFT JOIN employees e ON ar.employee_id = e.id
    WHERE ar.record_date >= ? AND ar.record_date <= ?
  `;
  const params = [start, end];
  
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(parseInt(departmentId));
  }
  
  sql += ' GROUP BY e.id ORDER BY late_count DESC, absent_count DESC LIMIT 20';
  
  const records = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: records });
});

router.get('/export/attendance', auth, isAdmin, (req, res) => {
  const { startDate, endDate, employeeId, departmentId } = req.query;
  
  let sql = `SELECT 
    ar.record_date,
    e.employee_no,
    e.name as employee_name,
    d.name as department_name,
    ar.work_start_time,
    ar.work_end_time,
    CASE WHEN ar.is_late = 1 THEN '是' ELSE '否' END as is_late,
    ar.late_minutes,
    CASE WHEN ar.is_early_leave = 1 THEN '是' ELSE '否' END as is_early_leave,
    ar.early_leave_minutes,
    CASE WHEN ar.is_absent = 1 THEN '是' ELSE '否' END as is_absent,
    ar.remark
    FROM attendance_records ar
    LEFT JOIN employees e ON ar.employee_id = e.id
    LEFT JOIN departments d ON e.department_id = d.id
    WHERE 1=1`;
  const params = [];
  
  if (startDate) {
    sql += ' AND ar.record_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND ar.record_date <= ?';
    params.push(endDate);
  }
  if (employeeId) {
    sql += ' AND ar.employee_id = ?';
    params.push(parseInt(employeeId));
  }
  if (departmentId) {
    sql += ' AND e.department_id = ?';
    params.push(parseInt(departmentId));
  }
  
  sql += ' ORDER BY ar.record_date DESC, e.employee_no';
  
  const records = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: records });
});

module.exports = router;
