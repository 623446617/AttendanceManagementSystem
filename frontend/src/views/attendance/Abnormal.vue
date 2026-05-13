<template>
  <div class="abnormal-attendance">
    <a-card title="异常考勤管理">
      <div class="toolbar">
        <a-range-picker v-model="dateRange" @change="fetchData" style="margin-right: 16px" />
        <a-select v-model="abnormalType" placeholder="异常类型" style="width: 120px; margin-right: 16px" allow-clear @change="fetchData">
          <a-select-option value="late">迟到</a-select-option>
          <a-select-option value="early">早退</a-select-option>
          <a-select-option value="absent">旷工</a-select-option>
        </a-select>
        <a-button type="primary" @click="handleGenerate">
          <a-icon type="sync" />生成考勤记录
        </a-button>
      </div>
      <a-row :gutter="16" style="margin-bottom: 16px">
        <a-col :span="6">
          <a-statistic title="迟到次数" :value="statistics.late_count || 0" :value-style="{ color: '#faad14' }" />
        </a-col>
        <a-col :span="6">
          <a-statistic title="早退次数" :value="statistics.early_leave_count || 0" :value-style="{ color: '#faad14' }" />
        </a-col>
        <a-col :span="6">
          <a-statistic title="旷工次数" :value="statistics.absent_count || 0" :value-style="{ color: '#cf1322' }" />
        </a-col>
        <a-col :span="6">
          <a-statistic title="总迟到时长" :value="statistics.total_late_minutes || 0" suffix="分钟" />
        </a-col>
      </a-row>
      <a-table :columns="columns" :data-source="data" :loading="loading" :pagination="pagination" @change="handleTableChange" row-key="id">
        <span slot="isLate" slot-scope="text">
          <a-tag v-if="text" color="orange">迟到</a-tag>
        </span>
        <span slot="isEarlyLeave" slot-scope="text">
          <a-tag v-if="text" color="orange">早退</a-tag>
        </span>
        <span slot="isAbsent" slot-scope="text">
          <a-tag v-if="text" color="red">旷工</a-tag>
        </span>
        <span slot="action" slot-scope="text, record">
          <a @click="handleRemark(record)">标注</a>
        </span>
      </a-table>
    </a-card>
    <a-modal title="生成考勤记录" :visible="generateVisible" @ok="handleGenerateOk" @cancel="generateVisible = false" :confirm-loading="generateLoading">
      <a-form :form="generateForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="开始日期">
          <a-date-picker v-decorator="['startDate', { rules: [{ required: true, message: '请选择开始日期' }] }]" style="width: 100%" />
        </a-form-item>
        <a-form-item label="结束日期">
          <a-date-picker v-decorator="['endDate', { rules: [{ required: true, message: '请选择结束日期' }] }]" style="width: 100%" />
        </a-form-item>
      </a-form>
    </a-modal>
    <a-modal title="异常标注" :visible="remarkVisible" @ok="handleRemarkOk" @cancel="remarkVisible = false" :confirm-loading="remarkLoading">
      <a-form :form="remarkForm" :label-col="{ span: 4 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="备注">
          <a-textarea v-decorator="['remark']" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getAbnormalList, getAbnormalStatistics, generateAttendanceRecords, updateAttendanceRemark } from '../../api'

export default {
  name: 'AbnormalAttendance',
  data() {
    return {
      columns: [
        { title: '工号', dataIndex: 'employee_no' },
        { title: '姓名', dataIndex: 'employee_name' },
        { title: '部门', dataIndex: 'department_name' },
        { title: '日期', dataIndex: 'record_date' },
        { title: '上班时间', dataIndex: 'work_start_time', customRender: text => text ? this.$moment(text).format('HH:mm:ss') : '-' },
        { title: '下班时间', dataIndex: 'work_end_time', customRender: text => text ? this.$moment(text).format('HH:mm:ss') : '-' },
        { title: '迟到', dataIndex: 'is_late', scopedSlots: { customRender: 'isLate' } },
        { title: '早退', dataIndex: 'is_early_leave', scopedSlots: { customRender: 'isEarlyLeave' } },
        { title: '旷工', dataIndex: 'is_absent', scopedSlots: { customRender: 'isAbsent' } },
        { title: '备注', dataIndex: 'remark' },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 80 }
      ],
      data: [],
      statistics: {},
      loading: false,
      pagination: { current: 1, pageSize: 10, total: 0 },
      dateRange: [],
      abnormalType: undefined,
      generateVisible: false,
      generateLoading: false,
      generateForm: this.$form.createForm(this),
      remarkVisible: false,
      remarkLoading: false,
      remarkForm: this.$form.createForm(this),
      remarkId: null
    }
  },
  created() {
    this.fetchData()
    this.fetchStatistics()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const params = {
          page: this.pagination.current,
          pageSize: this.pagination.pageSize,
          type: this.abnormalType
        }
        if (this.dateRange.length === 2) {
          params.startDate = this.dateRange[0].format('YYYY-MM-DD')
          params.endDate = this.dateRange[1].format('YYYY-MM-DD')
        }
        const res = await getAbnormalList(params)
        this.data = res.data.list
        this.pagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    async fetchStatistics() {
      try {
        const params = {}
        if (this.dateRange.length === 2) {
          params.startDate = this.dateRange[0].format('YYYY-MM-DD')
          params.endDate = this.dateRange[1].format('YYYY-MM-DD')
        }
        const res = await getAbnormalStatistics(params)
        this.statistics = res.data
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
        this.generateForm.resetFields()
      })
    },
    handleGenerateOk() {
      this.generateForm.validateFields(async (err, values) => {
        if (!err) {
          this.generateLoading = true
          try {
            await generateAttendanceRecords({
              startDate: values.startDate.format('YYYY-MM-DD'),
              endDate: values.endDate.format('YYYY-MM-DD')
            })
            this.$message.success('生成成功')
            this.generateVisible = false
            this.fetchData()
            this.fetchStatistics()
          } catch (error) {
            console.error(error)
          } finally {
            this.generateLoading = false
          }
        }
      })
    },
    handleRemark(record) {
      this.remarkId = record.id
      this.remarkVisible = true
      this.$nextTick(() => {
        this.remarkForm.setFieldsValue({ remark: record.remark })
      })
    },
    handleRemarkOk() {
      this.remarkForm.validateFields(async (err, values) => {
        if (!err) {
          this.remarkLoading = true
          try {
            await updateAttendanceRemark(this.remarkId, values)
            this.$message.success('标注成功')
            this.remarkVisible = false
            this.fetchData()
          } catch (error) {
            console.error(error)
          } finally {
            this.remarkLoading = false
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
