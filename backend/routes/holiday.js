const express = require('express');
const router = express.Router();
const { auth, isAdmin } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const { year, month } = req.query;
  let sql = 'SELECT * FROM holidays WHERE 1=1';
  const params = [];
  
  if (year) {
    sql += ' AND strftime("%Y", date) = ?';
    params.push(year);
  }
  if (month) {
    sql += ' AND strftime("%m", date) = ?';
    params.push(month.padStart(2, '0'));
  }
  
  sql += ' ORDER BY date';
  const list = req.db.prepare(sql).all(...params);
  res.json({ success: true, data: list });
});

router.get('/:id', auth, (req, res) => {
  const holiday = req.db.prepare('SELECT * FROM holidays WHERE id = ?').get(req.params.id);
  if (!holiday) {
    return res.status(404).json({ success: false, message: '节假日不存在' });
  }
  res.json({ success: true, data: holiday });
});

router.post('/', auth, isAdmin, (req, res) => {
  const { name, date, type, description } = req.body;
  
  const exist = req.db.prepare('SELECT id FROM holidays WHERE date = ?').get(date);
  if (exist) {
    return res.status(400).json({ success: false, message: '该日期已存在节假日配置' });
  }
  
  const result = req.db.prepare(`
    INSERT INTO holidays (name, date, type, description)
    VALUES (?, ?, ?, ?)
  `).run(name, date, type || 'holiday', description);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
});

router.put('/:id', auth, isAdmin, (req, res) => {
  const { name, date, type, description } = req.body;
  
  const exist = req.db.prepare('SELECT id FROM holidays WHERE date = ? AND id != ?').get(date, req.params.id);
  if (exist) {
    return res.status(400).json({ success: false, message: '该日期已存在节假日配置' });
  }
  
  req.db.prepare(`
    UPDATE holidays SET name = ?, date = ?, type = ?, description = ?
    WHERE id = ?
  `).run(name, date, type, description, req.params.id);
  
  res.json({ success: true, message: '更新成功' });
});

router.delete('/:id', auth, isAdmin, (req, res) => {
  req.db.prepare('DELETE FROM holidays WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

router.post('/batch', auth, isAdmin, (req, res) => {
  const { holidays } = req.body;
  
  const insert = req.db.prepare('INSERT OR REPLACE INTO holidays (name, date, type, description) VALUES (?, ?, ?, ?)');
  
  req.db.transaction(() => {
    holidays.forEach(h => {
      insert.run(h.name, h.date, h.type || 'holiday', h.description);
    });
  })();
  
  res.json({ success: true, message: '批量导入成功' });
});

module.exports = router;
