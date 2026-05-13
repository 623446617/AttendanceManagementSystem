<template>
  <div class="user-management">
    <a-card title="用户管理">
      <div class="toolbar">
        <a-button type="primary" @click="handleAdd">
          <a-icon type="plus" />新增用户
        </a-button>
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" :pagination="pagination" @change="handleTableChange" row-key="id">
        <span slot="role" slot-scope="text">
          <a-tag :color="text === 'admin' ? 'red' : 'blue'">{{ roleMap[text] || text }}</a-tag>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="text === 1 ? 'green' : 'red'">{{ text === 1 ? '启用' : '禁用' }}</a-tag>
        </span>
        <span slot="action" slot-scope="text, record">
          <a @click="handleEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a @click="handleResetPassword(record)">重置密码</a>
          <a-divider type="vertical" />
          <a-popconfirm title="确定删除?" @confirm="handleDelete(record)">
            <a style="color: red">删除</a>
          </a-popconfirm>
        </span>
      </a-table>
    </a-card>
    <a-modal :title="modalTitle" :visible="visible" @ok="handleOk" @cancel="visible = false" :confirm-loading="confirmLoading">
      <a-form :form="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="用户名" v-if="!editMode">
          <a-input v-decorator="['username', { rules: [{ required: true, message: '请输入用户名' }] }]" />
        </a-form-item>
        <a-form-item label="密码" v-if="!editMode">
          <a-input-password v-decorator="['password', { rules: [{ required: true, message: '请输入密码' }] }]" />
        </a-form-item>
        <a-form-item label="真实姓名">
          <a-input v-decorator="['realName', { rules: [{ required: true, message: '请输入真实姓名' }] }]" />
        </a-form-item>
        <a-form-item label="角色">
          <a-select v-decorator="['role', { rules: [{ required: true, message: '请选择角色' }] }]">
            <a-select-option value="admin">管理员</a-select-option>
            <a-select-option value="hr">人事</a-select-option>
            <a-select-option value="manager">部门经理</a-select-option>
            <a-select-option value="employee">普通员工</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="状态">
          <a-switch v-decorator="['status', { valuePropName: 'checked', initialValue: true }]" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getUserList, createUser, updateUser, deleteUser, resetPassword } from '../../api'

export default {
  name: 'UserManagement',
  data() {
    return {
      columns: [
        { title: '用户名', dataIndex: 'username' },
        { title: '真实姓名', dataIndex: 'real_name' },
        { title: '角色', dataIndex: 'role', scopedSlots: { customRender: 'role' } },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' } },
        { title: '创建时间', dataIndex: 'created_at' },
        { title: '操作', scopedSlots: { customRender: 'action' } }
      ],
      data: [],
      loading: false,
      pagination: { current: 1, pageSize: 10, total: 0 },
      visible: false,
      confirmLoading: false,
      editMode: false,
      editId: null,
      form: this.$form.createForm(this),
      roleMap: { admin: '管理员', hr: '人事', manager: '部门经理', employee: '普通员工' }
    }
  },
  computed: {
    modalTitle() {
      return this.editMode ? '编辑用户' : '新增用户'
    }
  },
  created() {
    this.fetchData()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const res = await getUserList({ page: this.pagination.current, pageSize: this.pagination.pageSize })
        this.data = res.data.list
        this.pagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    handleTableChange(pagination) {
      this.pagination.current = pagination.current
      this.fetchData()
    },
    handleAdd() {
      this.editMode = false
      this.editId = null
      this.visible = true
      this.$nextTick(() => {
        this.form.resetFields()
      })
    },
    handleEdit(record) {
      this.editMode = true
      this.editId = record.id
      this.visible = true
      this.$nextTick(() => {
        this.form.setFieldsValue({
          realName: record.real_name,
          role: record.role,
          status: record.status === 1
        })
      })
    },
    handleOk() {
      this.form.validateFields(async (err, values) => {
        if (!err) {
          this.confirmLoading = true
          try {
            const data = {
              ...values,
              status: values.status ? 1 : 0
            }
            if (this.editMode) {
              await updateUser(this.editId, data)
            } else {
              await createUser(data)
            }
            this.$message.success('操作成功')
            this.visible = false
            this.fetchData()
          } catch (error) {
            console.error(error)
          } finally {
            this.confirmLoading = false
          }
        }
      })
    },
    async handleDelete(record) {
      try {
        await deleteUser(record.id)
        this.$message.success('删除成功')
        this.fetchData()
      } catch (error) {
        console.error(error)
      }
    },
    handleResetPassword(record) {
      this.$confirm({
        title: '重置密码',
        content: '确定将该用户密码重置为 123456?',
        onOk: async () => {
          try {
            await resetPassword(record.id, { password: '123456' })
            this.$message.success('密码已重置为 123456')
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
.toolbar {
  margin-bottom: 16px;
}
</style>
