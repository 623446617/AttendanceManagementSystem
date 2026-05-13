const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'db', 'attendance.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = require('./config/database')(dbPath);

app.use((req, res, next) => {
  req.db = db;
  next();
});

const initDatabase = require('./init/initDatabase');
initDatabase(db);

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const departmentRoutes = require('./routes/department');
const employeeRoutes = require('./routes/employee');
const attendanceRulesRoutes = require('./routes/attendanceRules');
const holidayRoutes = require('./routes/holiday');
const clockRoutes = require('./routes/clock');
const leaveRoutes = require('./routes/leave');
const overtimeRoutes = require('./routes/overtime');
const abnormalRoutes = require('./routes/abnormal');
const monthlyRoutes = require('./routes/monthly');
const reportRoutes = require('./routes/report');

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance-rules', attendanceRulesRoutes);
app.use('/api/holidays', holidayRoutes);
app.use('/api/clock', clockRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/overtime', overtimeRoutes);
app.use('/api/abnormal', abnormalRoutes);
app.use('/api/monthly', monthlyRoutes);
app.use('/api/report', reportRoutes);

const frontendPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendPath)) {
  app.use(express.static(frontendPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: '服务器内部错误' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`服务器运行在端口 ${PORT}`);
  console.log(`数据库路径: ${dbPath}`);
});

module.exports = app;
