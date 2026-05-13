const express = require('express');
const router = express.Router();
const moment = require('moment');
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { page = 1, pageSize = 10, employeeId, year, month } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT ma.*, e.name as employee_name, e.employee_no, d.name as department_name 
    FROM monthly_attendance ma 
    LEFT JOIN employees e ON ma.employee_id = e.id 
    LEFT JOIN departments d ON e.department_id = d.id 
    WHERE 1=1`;
  const params = [];
  
  if (employeeId) {
    sql += ' AND ma.employee_id = ?';
    params.push(parseInt(employeeId));
  } else if (req.user.role !== 'admin') {
    sql += ' AND ma.employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (year) {
    sql += ' AND ma.year = ?';
    params.push(parseInt(year));
  }
  if (month) {
    sql += ' AND ma.month = ?';
    params.push(parseInt(month));
  }
  
  const countSql = sql.replace(/SELECT ma\.\*, e\.name as employee_name, e\.employee_no, d\.name as department_name/, 'SELECT COUNT(*) as total');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY ma.year DESC, ma.month DESC, ma.employee_id LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.post('/generate', auth, isAdmin, (req, res) => {
  const { year, month } = req.body;
  
  const employees = req.db.prepare('SELECT id FROM employees WHERE status = 1').all();
  
  const startDate = moment(`${year}-${month}-01`).format('YYYY-MM-DD');
  const endDate = moment(`${year}-${month}-01`).endOf('month').format('YYYY-MM-DD');
  
  const rule = req.db.prepare('SELECT * FROM attendance_rules WHERE is_default = 1').get();
  const holidays = req.db.prepare('SELECT date FROM holidays').all();
  const holidayDates = holidays.map(h => h.date);
  const workDays = rule ? rule.work_days.split(',').map(Number) : [1, 2, 3, 4, 5];
  
  let totalWorkDays = 0;
  let current = moment(startDate);
  while (current.isSameOrBefore(endDate)) {
    const dayOfWeek = current.day();
    if (workDays.includes(dayOfWeek) && !holidayDates.includes(current.format('YYYY-MM-DD'))) {
      totalWorkDays++;
    }
    current.add(1, 'day');
  }
  
  req.db.transaction(() => {
    employees.forEach(emp => {
      const records = req.db.prepare(`
        SELECT * FROM attendance_records 
        WHERE employee_id = ? AND record_date >= ? AND record_date <= ?
      `).all(emp.id, startDate, endDate);
      
      const actualDays = records.filter(r => r.work_start_time).length;
      const lateCount = records.reduce((sum, r) => sum + r.is_late, 0);
      const earlyLeaveCount = records.reduce((sum, r) => sum + r.is_early_leave, 0);
      const absentCount = records.reduce((sum, r) => sum + r.is_absent, 0);
      const overtimeHours = records.reduce((sum, r) => sum + (r.overtime_hours || 0), 0);
      
      const leaves = req.db.prepare(`
        SELECT SUM(days) as total_days FROM leave_applications 
        WHERE employee_id = ? AND status = 'approved' 
        AND start_date >= ? AND end_date <= ?
      `).get(emp.id, startDate, endDate);
      
      const leaveDays = leaves?.total_days || 0;
      
      const overtimes = req.db.prepare(`
        SELECT SUM(hours) as total_hours FROM overtime_applications 
        WHERE employee_id = ? AND status = 'approved' 
        AND start_time >= ? AND end_time <= ?
      `).get(emp.id, `${startDate} 00:00:00`, `${endDate} 23:59:59`);
      
      const totalOvertimeHours = overtimeHours + (overtimes?.total_hours || 0);
      
      req.db.prepare(`
        INSERT OR REPLACE INTO monthly_attendance 
        (employee_id, year, month, work_days, actual_days, late_count, early_leave_count, absent_count, leave_days, overtime_hours)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(emp.id, year, month, totalWorkDays, actualDays, lateCount, earlyLeaveCount, absentCount, leaveDays, totalOvertimeHours);
    });
  })();
  
  res.json({ success: true, message: '月度考勤汇总生成成功' });
});

router.get('/export', auth, (req, res) => {
  const { year, month, employeeId } = req.query;
  
  let sql = `SELECT ma.*, e.name as employee_name, e.employee_no, d.name as department_name 
    FROM monthly_attendance ma 
    LEFT JOIN employees e ON ma.employee_id = e.id 
    LEFT JOIN departments d ON e.department_id = d.id 
    WHERE ma.year = ? AND ma.month = ?`;
  const params = [parseInt(year), parseInt(month)];
  
  if (employeeId) {
    sql += ' AND ma.employee_id = ?';
    params.push(parseInt(employeeId));
  }
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: list });
});

module.exports = router;
