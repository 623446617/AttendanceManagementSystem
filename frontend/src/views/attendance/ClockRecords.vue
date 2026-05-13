<template>
  <div class="clock-records">
    <a-card title="打卡记录">
      <div class="toolbar">
        <a-range-picker v-model="dateRange" @change="fetchData" style="margin-right: 16px" />
        <a-select v-model="employeeId" placeholder="选择员工" style="width: 150px; margin-right: 16px" allow-clear @change="fetchData">
          <a-select-option v-for="emp in employees" :key="emp.id" :value="emp.id">
            {{ emp.name }}
          </a-select-option>
        </a-select>
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" :pagination="pagination" @change="handleTableChange" row-key="id">
        <span slot="type" slot-scope="text">
          <a-tag :color="text === 'in' ? 'green' : 'blue'">{{ text === 'in' ? '上班' : '下班' }}</a-tag>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="statusColor[text]">{{ statusMap[text] }}</a-tag>
        </span>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import { getClockRecords, getEmployeeList } from '../../api'

export default {
  name: 'ClockRecords',
  data() {
    return {
      columns: [
        { title: '工号', dataIndex: 'employee_no' },
        { title: '姓名', dataIndex: 'employee_name' },
        { title: '部门', dataIndex: 'department_name' },
        { title: '日期', dataIndex: 'clock_date' },
        { title: '时间', dataIndex: 'clock_time', customRender: text => this.$moment(text).format('HH:mm:ss') },
        { title: '类型', dataIndex: 'type', scopedSlots: { customRender: 'type' } },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' } },
        { title: '位置', dataIndex: 'location' }
      ],
      data: [],
      employees: [],
      loading: false,
      pagination: { current: 1, pageSize: 10, total: 0 },
      dateRange: [],
      employeeId: undefined,
      statusMap: { normal: '正常', late: '迟到', early: '早退', supplement: '补卡' },
      statusColor: { normal: 'green', late: 'red', early: 'orange', supplement: 'blue' }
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
          employeeId: this.employeeId
        }
        if (this.dateRange.length === 2) {
          params.startDate = this.dateRange[0].format('YYYY-MM-DD')
          params.endDate = this.dateRange[1].format('YYYY-MM-DD')
        }
        const res = await getClockRecords(params)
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
    }
  }
}
</script>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
</style>
