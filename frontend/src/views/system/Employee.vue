<template>
  <div class="employee-management">
    <a-card title="员工管理">
      <div class="toolbar">
        <a-button type="primary" @click="handleAdd">
          <a-icon type="plus" />新增员工
        </a-button>
        <a-input-search v-model="keyword" placeholder="搜索员工" style="width: 200px; margin-left: 16px" @search="fetchData" />
        <a-select v-model="departmentId" placeholder="选择部门" style="width: 150px; margin-left: 16px" allow-clear @change="fetchData">
          <a-select-option v-for="dept in departments" :key="dept.id" :value="dept.id">
            {{ dept.name }}
          </a-select-option>
        </a-select>
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" :pagination="pagination" @change="handleTableChange" row-key="id">
        <span slot="gender" slot-scope="text">
          {{ text === 'male' ? '男' : text === 'female' ? '女' : '' }}
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="text === 1 ? 'green' : 'red'">{{ text === 1 ? '在职' : '离职' }}</a-tag>
        </span>
        <span slot="action" slot-scope="text, record">
          <a @click="handleEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm title="确定删除?" @confirm="handleDelete(record)">
            <a style="color: red">删除</a>
          </a-popconfirm>
        </span>
      </a-table>
    </a-card>
    <a-modal :title="modalTitle" :visible="visible" @ok="handleOk" @cancel="visible = false" :confirm-loading="confirmLoading" width="700px">
      <a-form :form="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="工号">
              <a-input v-decorator="['employeeNo', { rules: [{ required: true, message: '请输入工号' }] }]" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="姓名">
              <a-input v-decorator="['name', { rules: [{ required: true, message: '请输入姓名' }] }]" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="部门">
              <a-select v-decorator="['departmentId', { rules: [{ required: true, message: '请选择部门' }] }]">
                <a-select-option v-for="dept in departments" :key="dept.id" :value="dept.id">
                  {{ dept.name }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="性别">
              <a-select v-decorator="['gender']">
                <a-select-option value="male">男</a-select-option>
                <a-select-option value="female">女</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="手机号">
              <a-input v-decorator="['phone']" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="邮箱">
              <a-input v-decorator="['email']" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="职位">
              <a-input v-decorator="['position']" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="入职日期">
              <a-date-picker v-decorator="['hireDate']" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="身份证号">
              <a-input v-decorator="['idCard']" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="状态">
              <a-select v-decorator="['status', { initialValue: 1 }]">
                <a-select-option :value="1">在职</a-select-option>
                <a-select-option :value="0">离职</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="地址" :label-col="{ span: 3 }" :wrapper-col="{ span: 20 }">
          <a-input v-decorator="['address']" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getEmployeeList, createEmployee, updateEmployee, deleteEmployee, getDepartmentList } from '../../api'

export default {
  name: 'EmployeeManagement',
  data() {
    return {
      columns: [
        { title: '工号', dataIndex: 'employee_no' },
        { title: '姓名', dataIndex: 'name' },
        { title: '部门', dataIndex: 'department_name' },
        { title: '职位', dataIndex: 'position' },
        { title: '手机号', dataIndex: 'phone' },
        { title: '性别', dataIndex: 'gender', scopedSlots: { customRender: 'gender' } },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' } },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      data: [],
      departments: [],
      loading: false,
      pagination: { current: 1, pageSize: 10, total: 0 },
      visible: false,
      confirmLoading: false,
      editMode: false,
      editId: null,
      keyword: '',
      departmentId: undefined,
      form: this.$form.createForm(this)
    }
  },
  computed: {
    modalTitle() {
      return this.editMode ? '编辑员工' : '新增员工'
    }
  },
  created() {
    this.fetchData()
    this.fetchDepartments()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const res = await getEmployeeList({
          page: this.pagination.current,
          pageSize: this.pagination.pageSize,
          keyword: this.keyword,
          departmentId: this.departmentId
        })
        this.data = res.data.list
        this.pagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    async fetchDepartments() {
      try {
        const res = await getDepartmentList()
        this.departments = res.data
      } catch (error) {
        console.error(error)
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
          employeeNo: record.employee_no,
          name: record.name,
          departmentId: record.department_id,
          gender: record.gender,
          phone: record.phone,
          email: record.email,
          position: record.position,
          hireDate: record.hire_date ? this.$moment(record.hire_date) : null,
          idCard: record.id_card,
          status: record.status,
          address: record.address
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
              hireDate: values.hireDate?.format('YYYY-MM-DD')
            }
            if (this.editMode) {
              await updateEmployee(this.editId, data)
            } else {
              await createEmployee(data)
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
        await deleteEmployee(record.id)
        this.$message.success('删除成功')
        this.fetchData()
      } catch (error) {
        console.error(error)
      }
    }
  }
}
</script>

<style scoped>
.toolbar {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
}
</style>
