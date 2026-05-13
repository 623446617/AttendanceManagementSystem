<template>
  <div class="monthly-attendance">
    <a-card title="月度考勤汇总">
      <div class="toolbar">
        <a-month-picker v-model="month" placeholder="选择月份" @change="fetchData" style="margin-right: 16px" />
        <a-select v-model="employeeId" placeholder="选择员工" style="width: 150px; margin-right: 16px" allow-clear @change="fetchData">
          <a-select-option v-for="emp in employees" :key="emp.id" :value="emp.id">
            {{ emp.name }}
          </a-select-option>
        </a-select>
        <a-button type="primary" @click="handleGenerate">
          <a-icon type="sync" />生成月报
        </a-button>
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" :pagination="pagination" @change="handleTableChange" row-key="id">
        <span slot="attendanceRate" slot-scope="text, record">
          {{ record.work_days > 0 ? ((record.actual_days / record.work_days) * 100).toFixed(1) : 0 }}%
        </span>
      </a-table>
    </a-card>
    <a-modal title="生成月度报表" :visible="generateVisible" @ok="handleGenerateOk" @cancel="generateVisible = false" :confirm-loading="generateLoading">
      <a-form :form="generateForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="年份">
          <a-input-number v-decorator="['year', { initialValue: this.$moment().year(), rules: [{ required: true }] }]" :min="2020" :max="2030" style="width: 100%" />
        </a-form-item>
        <a-form-item label="月份">
          <a-input-number v-decorator="['month', { initialValue: this.$moment().month() + 1, rules: [{ required: true }] }]" :min="1" :max="12" style="width: 100%" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getMonthlyList, generateMonthlyReport, getEmployeeList } from '../../api'

export default {
  name: 'MonthlyAttendance',
  data() {
    return {
      columns: [
        { title: '工号', dataIndex: 'employee_no' },
        { title: '姓名', dataIndex: 'employee_name' },
        { title: '部门', dataIndex: 'department_name' },
        { title: '应出勤天数', dataIndex: 'work_days' },
        { title: '实际出勤', dataIndex: 'actual_days' },
        { title: '出勤率', scopedSlots: { customRender: 'attendanceRate' } },
        { title: '迟到次数', dataIndex: 'late_count' },
        { title: '早退次数', dataIndex: 'early_leave_count' },
        { title: '旷工次数', dataIndex: 'absent_count' },
        { title: '请假天数', dataIndex: 'leave_days' },
        { title: '加班时长', dataIndex: 'overtime_hours', customRender: text => `${text || 0}小时` }
      ],
      data: [],
      employees: [],
      loading: false,
      pagination: { current: 1, pageSize: 10, total: 0 },
      month: this.$moment(),
      employeeId: undefined,
      generateVisible: false,
      generateLoading: false,
      generateForm: this.$form.createForm(this)
    }
  },
  created() {
    this.fetchData()
    this.fetchEmployees()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const params = {
          page: this.pagination.current,
          pageSize: this.pagination.pageSize,
          year: this.month?.year(),
          month: this.month?.month() + 1,
          employeeId: this.employeeId
        }
        const res = await getMonthlyList(params)
        this.data = res.data.list
        this.pagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    async fetchEmployees() {
      try {
        const res = await getEmployeeList({ pageSize: 1000 })
        this.employees = res.data.list
      } catch (error) {
        console.error(error)
      }
    },
    handleTableChange(pagination) {
      this.pagination.current = pagination.current
      this.fetchData()
    },
    handleGenerate() {
      this.generateVisible = true
      this.$nextTick(() => {
        this.generateForm.setFieldsValue({
          year: this.$moment().year(),
          month: this.$moment().month() + 1
        })
      })
    },
    handleGenerateOk() {
      this.generateForm.validateFields(async (err, values) => {
        if (!err) {
          this.generateLoading = true
          try {
            await generateMonthlyReport(values)
            this.$message.success('生成成功')
            this.generateVisible = false
            this.fetchData()
          } catch (error) {
            console.error(error)
          } finally {
            this.generateLoading = false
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
