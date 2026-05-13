import request from '../utils/request'

export function login(data) {
  return request.post('/auth/login', data)
}

export function logout() {
  return request.post('/auth/logout')
}

export function getUserInfo() {
  return request.get('/auth/info')
}

export function changePassword(data) {
  return request.post('/auth/change-password', data)
}

export function getUserList(params) {
  return request.get('/users', { params })
}

export function getUser(id) {
  return request.get(`/users/${id}`)
}

export function createUser(data) {
  return request.post('/users', data)
}

export function updateUser(id, data) {
  return request.put(`/users/${id}`, data)
}

export function deleteUser(id) {
  return request.delete(`/users/${id}`)
}

export function resetPassword(id, data) {
  return request.post(`/users/${id}/reset-password`, data)
}

export function getDepartmentTree() {
  return request.get('/departments')
}

export function getDepartmentList() {
  return request.get('/departments/list')
}

export function getDepartment(id) {
  return request.get(`/departments/${id}`)
}

export function createDepartment(data) {
  return request.post('/departments', data)
}

export function updateDepartment(id, data) {
  return request.put(`/departments/${id}`, data)
}

export function deleteDepartment(id) {
  return request.delete(`/departments/${id}`)
}

export function getEmployeeList(params) {
  return request.get('/employees', { params })
}

export function getEmployee(id) {
  return request.get(`/employees/${id}`)
}

export function createEmployee(data) {
  return request.post('/employees', data)
}

export function updateEmployee(id, data) {
  return request.put(`/employees/${id}`, data)
}

export function deleteEmployee(id) {
  return request.delete(`/employees/${id}`)
}

export function getAttendanceRules() {
  return request.get('/attendance-rules')
}

export function getDefaultRule() {
  return request.get('/attendance-rules/default')
}

export function getAttendanceRule(id) {
  return request.get(`/attendance-rules/${id}`)
}

export function createAttendanceRule(data) {
  return request.post('/attendance-rules', data)
}

export function updateAttendanceRule(id, data) {
  return request.put(`/attendance-rules/${id}`, data)
}

export function deleteAttendanceRule(id) {
  return request.delete(`/attendance-rules/${id}`)
}

export function getHolidays(params) {
  return request.get('/holidays', { params })
}

export function createHoliday(data) {
  return request.post('/holidays', data)
}

export function updateHoliday(id, data) {
  return request.put(`/holidays/${id}`, data)
}

export function deleteHoliday(id) {
  return request.delete(`/holidays/${id}`)
}

export function batchCreateHolidays(data) {
  return request.post('/holidays/batch', data)
}

export function clockIn(data) {
  return request.post('/clock/clock', data)
}

export function getTodayClock() {
  return request.get('/clock/today')
}

export function getClockRecords(params) {
  return request.get('/clock/records', { params })
}

export function applySupplement(data) {
  return request.post('/clock/supplement', data)
}

export function getSupplementList(params) {
  return request.get('/clock/supplement', { params })
}

export function approveSupplement(id, data) {
  return request.post(`/clock/supplement/${id}/approve`, data)
}

export function getLeaveList(params) {
  return request.get('/leave', { params })
}

export function getLeave(id) {
  return request.get(`/leave/${id}`)
}

export function applyLeave(data) {
  return request.post('/leave', data)
}

export function approveLeave(id, data) {
  return request.post(`/leave/${id}/approve`, data)
}

export function deleteLeave(id) {
  return request.delete(`/leave/${id}`)
}

export function getOvertimeList(params) {
  return request.get('/overtime', { params })
}

export function getOvertime(id) {
  return request.get(`/overtime/${id}`)
}

export function applyOvertime(data) {
  return request.post('/overtime', data)
}

export function approveOvertime(id, data) {
  return request.post(`/overtime/${id}/approve`, data)
}

export function deleteOvertime(id) {
  return request.delete(`/overtime/${id}`)
}

export function getAbnormalList(params) {
  return request.get('/abnormal', { params })
}

export function getAbnormalStatistics(params) {
  return request.get('/abnormal/statistics', { params })
}

export function generateAttendanceRecords(data) {
  return request.post('/abnormal/generate', data)
}

export function updateAttendanceRemark(id, data) {
  return request.put(`/abnormal/${id}/remark`, data)
}

export function getMonthlyList(params) {
  return request.get('/monthly', { params })
}

export function generateMonthlyReport(data) {
  return request.post('/monthly/generate', data)
}

export function exportMonthly(params) {
  return request.get('/monthly/export', { params })
}

export function getReportOverview(params) {
  return request.get('/report/overview', { params })
}

export function getDailyChart(params) {
  return request.get('/report/chart/daily', { params })
}

export function getDepartmentChart(params) {
  return request.get('/report/chart/department', { params })
}

export function getEmployeeChart(params) {
  return request.get('/report/chart/employee', { params })
}

export function exportAttendance(params) {
  return request.get('/report/export/attendance', { params })
}
