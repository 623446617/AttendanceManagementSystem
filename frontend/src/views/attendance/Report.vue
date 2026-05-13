<template>
  <div class="report">
    <a-card title="数据报表统计">
      <div class="toolbar">
        <a-range-picker v-model="dateRange" @change="fetchAllData" style="margin-right: 16px" />
        <a-select v-model="departmentId" placeholder="选择部门" style="width: 150px" allow-clear @change="fetchAllData">
          <a-select-option v-for="dept in departments" :key="dept.id" :value="dept.id">
            {{ dept.name }}
          </a-select-option>
        </a-select>
      </div>
      <a-row :gutter="16" style="margin-bottom: 16px">
        <a-col :span="4">
          <a-statistic title="员工总数" :value="overview.totalEmployees || 0">
            <template slot="prefix"><a-icon type="team" /></template>
          </a-statistic>
        </a-col>
        <a-col :span="4">
          <a-statistic title="迟到次数" :value="overview.lateCount || 0" :value-style="{ color: '#faad14' }">
            <template slot="prefix"><a-icon type="clock-circle" /></template>
          </a-statistic>
        </a-col>
        <a-col :span="4">
          <a-statistic title="早退次数" :value="overview.earlyLeaveCount || 0" :value-style="{ color: '#faad14' }">
            <template slot="prefix"><a-icon type="logout" /></template>
          </a-statistic>
        </a-col>
        <a-col :span="4">
          <a-statistic title="旷工次数" :value="overview.absentCount || 0" :value-style="{ color: '#cf1322' }">
            <template slot="prefix"><a-icon type="stop" /></template>
          </a-statistic>
        </a-col>
        <a-col :span="4">
          <a-statistic title="请假次数" :value="overview.leaveCount || 0">
            <template slot="prefix"><a-icon type="solution" /></template>
          </a-statistic>
        </a-col>
        <a-col :span="4">
          <a-statistic title="加班时长" :value="overview.overtimeHours || 0" suffix="小时">
            <template slot="prefix"><a-icon type="thunderbolt" /></template>
          </a-statistic>
        </a-col>
      </a-row>
      <a-row :gutter="16">
        <a-col :span="12">
          <a-card title="每日考勤趋势">
            <div ref="dailyChart" style="height: 300px"></div>
          </a-card>
        </a-col>
        <a-col :span="12">
          <a-card title="部门考勤统计">
            <div ref="deptChart" style="height: 300px"></div>
          </a-card>
        </a-col>
      </a-row>
      <a-row :gutter="16" style="margin-top: 16px">
        <a-col :span="24">
          <a-card title="员工考勤排行">
            <a-table :columns="employeeColumns" :data-source="employeeData" :loading="employeeLoading" :pagination="false" row-key="employee_no" size="small">
              <span slot="rate" slot-scope="text, record">
                <a-progress :percent="record.total_count > 0 ? ((record.total_count - record.late_count - record.absent_count) / record.total_count * 100) : 100" :stroke-color="{ '0%': '#108ee9', '100%': '#87d068' }" />
              </span>
            </a-table>
          </a-card>
        </a-col>
      </a-row>
    </a-card>
  </div>
</template>

<script>
import * as echarts from 'echarts'
import { getReportOverview, getDailyChart, getDepartmentChart, getEmployeeChart, getDepartmentList } from '../../api'

export default {
  name: 'Report',
  data() {
    return {
      overview: {},
      dailyData: [],
      deptData: [],
      employeeData: [],
      departments: [],
      employeeLoading: false,
      dateRange: [],
      departmentId: undefined,
      employeeColumns: [
        { title: '工号', dataIndex: 'employee_no' },
        { title: '姓名', dataIndex: 'employee_name' },
        { title: '出勤天数', dataIndex: 'total_count' },
        { title: '迟到次数', dataIndex: 'late_count' },
        { title: '早退次数', dataIndex: 'early_leave_count' },
        { title: '旷工次数', dataIndex: 'absent_count' },
        { title: '出勤率', scopedSlots: { customRender: 'rate' }, width: 200 }
      ],
      dailyChart: null,
      deptChart: null
    }
  },
  created() {
    this.fetchAllData()
    this.fetchDepartments()
  },
  mounted() {
    this.initCharts()
  },
  beforeDestroy() {
    if (this.dailyChart) {
      this.dailyChart.dispose()
    }
    if (this.deptChart) {
      this.deptChart.dispose()
    }
  },
  methods: {
    initCharts() {
      this.dailyChart = echarts.init(this.$refs.dailyChart)
      this.deptChart = echarts.init(this.$refs.deptChart)
      window.addEventListener('resize', () => {
        this.dailyChart?.resize()
        this.deptChart?.resize()
      })
    },
    async fetchAllData() {
      await Promise.all([
        this.fetchOverview(),
        this.fetchDailyChart(),
        this.fetchDeptChart(),
        this.fetchEmployeeChart()
      ])
    },
    async fetchDepartments() {
      try {
        const res = await getDepartmentList()
        this.departments = res.data
      } catch (error) {
        console.error(error)
      }
    },
    getParams() {
      const params = { departmentId: this.departmentId }
      if (this.dateRange.length === 2) {
        params.startDate = this.dateRange[0].format('YYYY-MM-DD')
        params.endDate = this.dateRange[1].format('YYYY-MM-DD')
      }
      return params
    },
    async fetchOverview() {
      try {
        const res = await getReportOverview(this.getParams())
        this.overview = res.data
      } catch (error) {
        console.error(error)
      }
    },
    async fetchDailyChart() {
      try {
        const res = await getDailyChart(this.getParams())
        this.dailyData = res.data
        this.renderDailyChart()
      } catch (error) {
        console.error(error)
      }
    },
    async fetchDeptChart() {
      try {
        const res = await getDepartmentChart(this.getParams())
        this.deptData = res.data
        this.renderDeptChart()
      } catch (error) {
        console.error(error)
      }
    },
    async fetchEmployeeChart() {
      this.employeeLoading = true
      try {
        const res = await getEmployeeChart(this.getParams())
        this.employeeData = res.data
      } catch (error) {
        console.error(error)
      } finally {
        this.employeeLoading = false
      }
    },
    renderDailyChart() {
      const option = {
        tooltip: { trigger: 'axis' },
        legend: { data: ['出勤', '迟到', '早退', '旷工'] },
        xAxis: { type: 'category', data: this.dailyData.map(d => d.record_date) },
        yAxis: { type: 'value' },
        series: [
          { name: '出勤', type: 'line', data: this.dailyData.map(d => d.total_count - d.late_count - d.absent_count) },
          { name: '迟到', type: 'line', data: this.dailyData.map(d => d.late_count) },
          { name: '早退', type: 'line', data: this.dailyData.map(d => d.early_leave_count) },
          { name: '旷工', type: 'line', data: this.dailyData.map(d => d.absent_count) }
        ]
      }
      this.dailyChart?.setOption(option)
    },
    renderDeptChart() {
      const option = {
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { data: ['出勤', '迟到', '早退', '旷工'] },
        xAxis: { type: 'category', data: this.deptData.map(d => d.department_name) },
        yAxis: { type: 'value' },
        series: [
          { name: '出勤', type: 'bar', stack: 'total', data: this.deptData.map(d => d.total_count - d.late_count - d.absent_count) },
          { name: '迟到', type: 'bar', stack: 'total', data: this.deptData.map(d => d.late_count) },
          { name: '早退', type: 'bar', stack: 'total', data: this.deptData.map(d => d.early_leave_count) },
          { name: '旷工', type: 'bar', stack: 'total', data: this.deptData.map(d => d.absent_count) }
        ]
      }
      this.deptChart?.setOption(option)
    }
  }
}
</script>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
</style>
