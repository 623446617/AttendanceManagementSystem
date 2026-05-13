const express = require('express');
const router = express.Router();
const { auth, isAdmin, hasPermission } = require('../middleware/auth');

router.get('/', auth, (req, res) => {
  const list = req.db.prepare('SELECT * FROM departments ORDER BY sort_order, id').all();
  
  const buildTree = (items, parentId = null) => {
    return items
      .filter(item => item.parent_id === parentId)
      .map(item => ({
        ...item,
        children: buildTree(items, item.id)
      }));
  };
  
  res.json({ success: true, data: buildTree(list) });
});

router.get('/list', auth, (req, res) => {
  const list = req.db.prepare('SELECT * FROM departments ORDER BY sort_order, id').all();
  res.json({ success: true, data: list });
});

router.get('/:id', auth, (req, res) => {
  const dept = req.db.prepare('SELECT * FROM departments WHERE id = ?').get(req.params.id);
  if (!dept) {
    return res.status(404).json({ success: false, message: '部门不存在' });
  }
  res.json({ success: true, data: dept });
});

router.post('/', auth, isAdmin, (req, res) => {
  const { name, parentId, managerId, description, sortOrder } = req.body;
  
  const result = req.db.prepare(`
    INSERT INTO departments (name, parent_id, manager_id, description, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, parentId || null, managerId || null, description, sortOrder || 0);
  
  res.json({ success: true, data: { id: result.lastInsertRowid }, message: '创建成功' });
});

router.put('/:id', auth, isAdmin, (req, res) => {
  const { name, parentId, managerId, description, sortOrder } = req.body;
  
  if (parseInt(req.params.id) === parseInt(parentId)) {
    return res.status(400).json({ success: false, message: '父部门不能是自己' });
  }
  
  req.db.prepare(`
    UPDATE departments SET name = ?, parent_id = ?, manager_id = ?, description = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(name, parentId || null, managerId || null, description, sortOrder || 0, req.params.id);
  
  res.json({ success: true, message: '更新成功' });
});

router.delete('/:id', auth, isAdmin, (req, res) => {
  const children = req.db.prepare('SELECT id FROM departments WHERE parent_id = ?').all(req.params.id);
  if (children.length > 0) {
    return res.status(400).json({ success: false, message: '存在子部门，不能删除' });
  }
  
  const employees = req.db.prepare('SELECT id FROM employees WHERE department_id = ?').all(req.params.id);
  if (employees.length > 0) {
    return res.status(400).json({ success: false, message: '部门下存在员工，不能删除' });
  }
  
  req.db.prepare('DELETE FROM departments WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '删除成功' });
});

module.exports = router;
