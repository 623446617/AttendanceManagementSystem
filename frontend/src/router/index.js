import Vue from 'vue'
import VueRouter from 'vue-router'
import store from '../store'

Vue.use(VueRouter)

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('../views/Layout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '工作台', icon: 'dashboard' }
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('../views/system/User.vue'),
        meta: { title: '用户管理', icon: 'user', permission: 'user' }
      },
      {
        path: 'department',
        name: 'Department',
        component: () => import('../views/system/Department.vue'),
        meta: { title: '部门管理', icon: 'apartment', permission: 'department' }
      },
      {
        path: 'employee',
        name: 'Employee',
        component: () => import('../views/system/Employee.vue'),
        meta: { title: '员工管理', icon: 'team', permission: 'employee' }
      },
      {
        path: 'attendance-rules',
        name: 'AttendanceRules',
        component: () => import('../views/attendance/Rules.vue'),
        meta: { title: '考勤规则', icon: 'setting', permission: 'attendance' }
      },
      {
        path: 'holidays',
        name: 'Holidays',
        component: () => import('../views/attendance/Holidays.vue'),
        meta: { title: '节假日设置', icon: 'calendar', permission: 'attendance' }
      },
      {
        path: 'clock',
        name: 'Clock',
        component: () => import('../views/attendance/Clock.vue'),
        meta: { title: '打卡', icon: 'clock-circle' }
      },
      {
        path: 'clock-records',
        name: 'ClockRecords',
        component: () => import('../views/attendance/ClockRecords.vue'),
        meta: { title: '打卡记录', icon: 'file-text', permission: 'attendance' }
      },
      {
        path: 'leave',
        name: 'Leave',
        component: () => import('../views/attendance/Leave.vue'),
        meta: { title: '请假管理', icon: 'solution', permission: 'leave' }
      },
      {
        path: 'overtime',
        name: 'Overtime',
        component: () => import('../views/attendance/Overtime.vue'),
        meta: { title: '加班管理', icon: 'thunderbolt', permission: 'leave' }
      },
      {
        path: 'abnormal',
        name: 'Abnormal',
        component: () => import('../views/attendance/Abnormal.vue'),
        meta: { title: '异常考勤', icon: 'warning', permission: 'attendance' }
      },
      {
        path: 'monthly',
        name: 'Monthly',
        component: () => import('../views/attendance/Monthly.vue'),
        meta: { title: '月度汇总', icon: 'bar-chart', permission: 'attendance' }
      },
      {
        path: 'report',
        name: 'Report',
        component: () => import('../views/attendance/Report.vue'),
        meta: { title: '数据报表', icon: 'line-chart', permission: 'report' }
      }
    ]
  }
]

const router = new VueRouter({
  mode: 'history',
  base: process.env.BASE_URL,
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 考勤管理系统` : '考勤管理系统'
  
  const token = store.state.token
  if (to.path !== '/login' && !token) {
    next('/login')
  } else {
    next()
  }
})

export default router
