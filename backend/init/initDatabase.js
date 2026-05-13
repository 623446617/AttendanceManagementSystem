const bcrypt = require('bcryptjs');

module.exports = (db) => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      real_name TEXT,
      role TEXT DEFAULT 'employee',
      permissions TEXT,
      status INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      code TEXT UNIQUE NOT NULL,
      permissions TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      parent_id INTEGER,
      manager_id INTEGER,
      description TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      department_id INTEGER,
      employee_no TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      gender TEXT,
      birth_date DATE,
      id_card TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      position TEXT,
      hire_date DATE,
      leave_date DATE,
      status INTEGER DEFAULT 1,
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attendance_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      work_start_time TEXT DEFAULT '09:00',
      work_end_time TEXT DEFAULT '18:00',
      late_threshold INTEGER DEFAULT 15,
      early_leave_threshold INTEGER DEFAULT 15,
      absent_threshold INTEGER DEFAULT 60,
      work_days TEXT DEFAULT '1,2,3,4,5',
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS holidays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      date DATE NOT NULL,
      type TEXT DEFAULT 'holiday',
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS clock_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      clock_date DATE NOT NULL,
      clock_time DATETIME NOT NULL,
      type TEXT NOT NULL,
      location TEXT,
      remark TEXT,
      status TEXT DEFAULT 'normal',
      ip_address TEXT,
      device_info TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS supplement_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      clock_date DATE NOT NULL,
      clock_time TIME NOT NULL,
      type TEXT NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending',
      approver_id INTEGER,
      approve_time DATETIME,
      approve_remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS leave_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      leave_type TEXT NOT NULL,
      start_date DATETIME NOT NULL,
      end_date DATETIME NOT NULL,
      days REAL NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending',
      approver_id INTEGER,
      approve_time DATETIME,
      approve_remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS overtime_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      start_time DATETIME NOT NULL,
      end_time DATETIME NOT NULL,
      hours REAL NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending',
      approver_id INTEGER,
      approve_time DATETIME,
      approve_remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS attendance_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      record_date DATE NOT NULL,
      work_start_time DATETIME,
      work_end_time DATETIME,
      is_late INTEGER DEFAULT 0,
      is_early_leave INTEGER DEFAULT 0,
      is_absent INTEGER DEFAULT 0,
      late_minutes INTEGER DEFAULT 0,
      early_leave_minutes INTEGER DEFAULT 0,
      leave_type TEXT,
      overtime_hours REAL DEFAULT 0,
      remark TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(employee_id, record_date)
    );

    CREATE TABLE IF NOT EXISTS monthly_attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      year INTEGER NOT NULL,
      month INTEGER NOT NULL,
      work_days INTEGER DEFAULT 0,
      actual_days INTEGER DEFAULT 0,
      late_count INTEGER DEFAULT 0,
      early_leave_count INTEGER DEFAULT 0,
      absent_count INTEGER DEFAULT 0,
      leave_days REAL DEFAULT 0,
      overtime_hours REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(employee_id, year, month)
    );

    CREATE TABLE IF NOT EXISTS approval_flows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      approver_id INTEGER NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const adminExists = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (username, password, real_name, role, permissions, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('admin', hashedPassword, '系统管理员', 'admin', 'all', 1);
  }

  const defaultRule = db.prepare('SELECT id FROM attendance_rules WHERE is_default = 1').get();
  if (!defaultRule) {
    db.prepare(`
      INSERT INTO attendance_rules (name, work_start_time, work_end_time, late_threshold, early_leave_threshold, absent_threshold, work_days, is_default)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run('默认考勤规则', '09:00', '18:00', 15, 15, 60, '1,2,3,4,5', 1);
  }

  const defaultRoles = db.prepare('SELECT id FROM roles').all();
  if (defaultRoles.length === 0) {
    db.prepare(`INSERT INTO roles (name, code, permissions, description) VALUES (?, ?, ?, ?)`).run('管理员', 'admin', 'all', '系统管理员，拥有所有权限');
    db.prepare(`INSERT INTO roles (name, code, permissions, description) VALUES (?, ?, ?, ?)`).run('人事', 'hr', 'employee,attendance,leave,report', '人事管理权限');
    db.prepare(`INSERT INTO roles (name, code, permissions, description) VALUES (?, ?, ?, ?)`).run('部门经理', 'manager', 'department,attendance,approve', '部门管理权限');
    db.prepare(`INSERT INTO roles (name, code, permissions, description) VALUES (?, ?, ?, ?)`).run('普通员工', 'employee', 'clock,leave', '普通员工权限');
  }

  console.log('数据库初始化完成');
};
