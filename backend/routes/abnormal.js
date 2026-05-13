const express = require('express');
const router = express.Router();
const moment = require('moment');
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { page = 1, pageSize = 10, employeeId, startDate, endDate, type } = req.query;
  const offset = (page - 1) * pageSize;
  
  let sql = `SELECT ar.*, e.name as employee_name, e.employee_no, d.name as department_name 
    FROM attendance_records ar 
    LEFT JOIN employees e ON ar.employee_id = e.id 
    LEFT JOIN departments d ON e.department_id = d.id 
    WHERE 1=1`;
  const params = [];
  
  if (employeeId) {
    sql += ' AND ar.employee_id = ?';
    params.push(parseInt(employeeId));
  } else if (req.user.role !== 'admin') {
    sql += ' AND ar.employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (startDate) {
    sql += ' AND ar.record_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND ar.record_date <= ?';
    params.push(endDate);
  }
  
  if (type === 'late') {
    sql += ' AND ar.is_late = 1';
  } else if (type === 'early') {
    sql += ' AND ar.is_early_leave = 1';
  } else if (type === 'absent') {
    sql += ' AND ar.is_absent = 1';
  }
  
  const countSql = sql.replace(/SELECT ar\.\*, e\.name as employee_name, e\.employee_no, d\.name as department_name/, 'SELECT COUNT(*) as total');
  const total = req.db.prepare(countSql).get(...params).total;
  
  sql += ' ORDER BY ar.record_date DESC LIMIT ? OFFSET ?';
  params.push(parseInt(pageSize), offset);
  
  const list = req.db.prepare(sql).all(...params);
  
  res.json({ success: true, data: { list, total, page: parseInt(page), pageSize: parseInt(pageSize) } });
});

router.get('/statistics', auth, (req, res) => {
  const { employeeId, startDate, endDate } = req.query;
  
  let sql = `SELECT 
    COUNT(*) as total_days,
    SUM(is_late) as late_count,
    SUM(is_early_leave) as early_leave_count,
    SUM(is_absent) as absent_count,
    SUM(late_minutes) as total_late_minutes,
    SUM(early_leave_minutes) as total_early_leave_minutes,
    SUM(overtime_hours) as total_overtime_hours
    FROM attendance_records WHERE 1=1`;
  const params = [];
  
  if (employeeId) {
    sql += ' AND employee_id = ?';
    params.push(parseInt(employeeId));
  } else if (req.user.role !== 'admin') {
    sql += ' AND employee_id = ?';
    params.push(req.user.employeeId);
  }
  
  if (startDate) {
    sql += ' AND record_date >= ?';
    params.push(startDate);
  }
  if (endDate) {
    sql += ' AND record_date <= ?';
    params.push(endDate);
  }
  
  const stats = req.db.prepare(sql).get(...params);
  
  res.json({ success: true, data: stats });
});

router.post('/generate', auth, isAdmin, (req, res) => {
  const { startDate, endDate } = req.body;
  
  const employees = req.db.prepare('SELECT id FROM employees WHERE status = 1').all();
  const rule = req.db.prepare('SELECT * FROM attendance_rules WHERE is_default = 1').get();
  const holidays = req.db.prepare('SELECT date FROM holidays').all();
  const holidayDates = holidays.map(h => h.date);
  
  const workDays = rule ? rule.work_days.split(',').map(Number) : [1, 2, 3, 4, 5];
  
  const start = moment(startDate);
  const end = moment(endDate);
  
  req.db.transaction(() => {
    employees.forEach(emp => {
      let current = moment(start);
      while (current.isSameOrBefore(end)) {
        const dateStr = current.format('YYYY-MM-DD');
        const dayOfWeek = current.day();
        
        if (workDays.includes(dayOfWeek) && !holidayDates.includes(dateStr)) {
          const clockRecords = req.db.prepare(`
            SELECT * FROM clock_records 
            WHERE employee_id = ? AND clock_date = ?
            ORDER BY clock_time
          `).all(emp.id, dateStr);
          
          const clockIn = clockRecords.find(r => r.type === 'in');
          const clockOut = clockRecords.find(r => r.type === 'out');
          
          let isLate = 0, isEarlyLeave = 0, isAbsent = 0;
          let lateMinutes = 0, earlyLeaveMinutes = 0;
          
          if (rule) {
            if (clockIn) {
              const clockInTime = moment(clockIn.clock_time);
              const workStart = moment(`${dateStr} ${rule.work_start_time}`);
              if (clockInTime.isAfter(workStart)) {
                isLate = 1;
                lateMinutes = clockInTime.diff(workStart, 'minutes');
              }
            } else {
              isAbsent = 1;
            }
            
            if (clockOut) {
              const clockOutTime = moment(clockOut.clock_time);
              const workEnd = moment(`${dateStr} ${rule.work_end_time}`);
              if (clockOutTime.isBefore(workEnd)) {
                isEarlyLeave = 1;
                earlyLeaveMinutes = workEnd.diff(clockOutTime, 'minutes');
              }
            }
          }
          
          req.db.prepare(`
            INSERT OR REPLACE INTO attendance_records 
            (employee_id, record_date, work_start_time, work_end_time, is_late, is_early_leave, is_absent, late_minutes, early_leave_minutes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            emp.id, dateStr, 
            clockIn?.clock_time || null, 
            clockOut?.clock_time || null,
            isLate, isEarlyLeave, isAbsent, lateMinutes, earlyLeaveMinutes
          );
        }
        
        current.add(1, 'day');
      }
    });
  })();
  
  res.json({ success: true, message: '考勤记录生成成功' });
});

router.put('/:id/remark', auth, isAdmin, (req, res) => {
  const { remark } = req.body;
  
  req.db.prepare('UPDATE attendance_records SET remark = ? WHERE id = ?').run(remark, req.params.id);
  
  res.json({ success: true, message: '标注成功' });
});

module.exports = router;
