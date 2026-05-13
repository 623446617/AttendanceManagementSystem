<template>
  <a-layout class="layout">
    <a-layout-sider v-model="collapsed" :trigger="null" collapsible>
      <div class="logo">
        <h1 v-if="!collapsed">考勤管理系统</h1>
        <span v-else>考勤</span>
      </div>
      <a-menu
        theme="dark"
        mode="inline"
        :selected-keys="selectedKeys"
        :open-keys="openKeys"
        @select="handleSelect"
      >
        <a-menu-item key="dashboard">
          <a-icon type="dashboard" />
          <span>工作台</span>
        </a-menu-item>
        <a-sub-menu key="system" v-if="isAdmin">
          <span slot="title"><a-icon type="setting" /><span>系统管理</span></span>
          <a-menu-item key="user"><a-icon type="user" /><span>用户管理</span></a-menu-item>
          <a-menu-item key="department"><a-icon type="apartment" /><span>部门管理</span></a-menu-item>
          <a-menu-item key="employee"><a-icon type="team" /><span>员工管理</span></a-menu-item>
        </a-sub-menu>
        <a-sub-menu key="attendance">
          <span slot="title"><a-icon type="clock-circle" /><span>考勤管理</span></span>
          <a-menu-item key="clock"><a-icon type="clock-circle" /><span>打卡</span></a-menu-item>
          <a-menu-item key="clock-records" v-if="isAdmin"><a-icon type="file-text" /><span>打卡记录</span></a-menu-item>
          <a-menu-item key="attendance-rules" v-if="isAdmin"><a-icon type="setting" /><span>考勤规则</span></a-menu-item>
          <a-menu-item key="holidays" v-if="isAdmin"><a-icon type="calendar" /><span>节假日设置</span></a-menu-item>
        </a-sub-menu>
        <a-sub-menu key="leave">
          <span slot="title"><a-icon type="solution" /><span>请假加班</span></span>
          <a-menu-item key="leave"><a-icon type="solution" /><span>请假管理</span></a-menu-item>
          <a-menu-item key="overtime"><a-icon type="thunderbolt" /><span>加班管理</span></a-menu-item>
        </a-sub-menu>
        <a-sub-menu key="statistics" v-if="isAdmin">
          <span slot="title"><a-icon type="bar-chart" /><span>统计报表</span></span>
          <a-menu-item key="abnormal"><a-icon type="warning" /><span>异常考勤</span></a-menu-item>
          <a-menu-item key="monthly"><a-icon type="bar-chart" /><span>月度汇总</span></a-menu-item>
          <a-menu-item key="report"><a-icon type="line-chart" /><span>数据报表</span></a-menu-item>
        </a-sub-menu>
      </a-menu>
    </a-layout-sider>
    <a-layout>
      <a-layout-header class="header">
        <a-icon
          class="trigger"
          :type="collapsed ? 'menu-unfold' : 'menu-fold'"
          @click="collapsed = !collapsed"
        />
        <div class="header-right">
          <a-dropdown>
            <span class="user-info">
              <a-icon type="user" />
              {{ user.realName || user.username }}
            </span>
            <a-menu slot="overlay">
              <a-menu-item @click="handleChangePassword">
                <a-icon type="key" />修改密码
              </a-menu-item>
              <a-menu-divider />
              <a-menu-item @click="handleLogout">
                <a-icon type="logout" />退出登录
              </a-menu-item>
            </a-menu>
          </a-dropdown>
        </div>
      </a-layout-header>
      <a-layout-content class="content">
        <router-view />
      </a-layout-content>
    </a-layout>
    <a-modal
      title="修改密码"
      :visible="passwordVisible"
      @ok="handlePasswordOk"
      @cancel="passwordVisible = false"
    >
      <a-form :form="passwordForm">
        <a-form-item label="原密码">
          <a-input-password
            v-decorator="['oldPassword', { rules: [{ required: true, message: '请输入原密码' }] }]"
          />
        </a-form-item>
        <a-form-item label="新密码">
          <a-input-password
            v-decorator="['newPassword', { rules: [{ required: true, message: '请输入新密码' }] }]"
          />
        </a-form-item>
        <a-form-item label="确认密码">
          <a-input-password
            v-decorator="['confirmPassword', { rules: [{ required: true, message: '请确认新密码' }] }]"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </a-layout>
</template>

<script>
import { changePassword } from '../api'

export default {
  name: 'Layout',
  data() {
    return {
      collapsed: false,
      selectedKeys: ['dashboard'],
      openKeys: ['attendance', 'leave', 'statistics', 'system'],
      passwordVisible: false,
      passwordForm: this.$form.createForm(this)
    }
  },
  computed: {
    user() {
      return this.$store.state.user
    },
    isAdmin() {
      return this.$store.getters.isAdmin
    }
  },
  watch: {
    $route: {
      immediate: true,
      handler(route) {
        this.selectedKeys = [route.name?.toLowerCase() || 'dashboard']
      }
    }
  },
  methods: {
    handleSelect({ key }) {
      this.$router.push(`/${key}`)
    },
    handleLogout() {
      this.$store.dispatch('logout')
      this.$router.push('/login')
    },
    handleChangePassword() {
      this.passwordVisible = true
      this.passwordForm.resetFields()
    },
    handlePasswordOk() {
      this.passwordForm.validateFields(async (err, values) => {
        if (!err) {
          if (values.newPassword !== values.confirmPassword) {
            this.$message.error('两次密码输入不一致')
            return
          }
          try {
            await changePassword(values)
            this.$message.success('密码修改成功')
            this.passwordVisible = false
          } catch (error) {
            console.error(error)
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.layout {
  height: 100vh;
}
.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: bold;
}
.logo h1 {
  color: #fff;
  margin: 0;
  font-size: 18px;
}
.header {
  background: #fff;
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.trigger {
  font-size: 18px;
  cursor: pointer;
  transition: color 0.3s;
}
.trigger:hover {
  color: #1890ff;
}
.header-right {
  display: flex;
  align-items: center;
}
.user-info {
  cursor: pointer;
}
.content {
  margin: 16px;
  padding: 24px;
  background: #fff;
  border-radius: 4px;
  overflow: auto;
}
</style>
