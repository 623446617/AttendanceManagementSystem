<template>
  <div class="leave-management">
    <a-card title="请假管理">
      <a-tabs default-active-key="1">
        <a-tab-pane key="1" tab="我的请假">
          <div class="toolbar">
            <a-button type="primary" @click="handleApply">
              <a-icon type="plus" />申请请假
            </a-button>
          </div>
          <a-table :columns="columns" :data-source="myData" :loading="myLoading" :pagination="myPagination" @change="handleMyTableChange" row-key="id">
            <span slot="leaveType" slot-scope="text">
              {{ leaveTypeMap[text] }}
            </span>
            <span slot="status" slot-scope="text">
              <a-tag :color="statusColor[text]">{{ statusMap[text] }}</a-tag>
            </span>
            <span slot="action" slot-scope="text, record">
              <template v-if="record.status === 'pending'">
                <a-popconfirm title="确定撤销?" @confirm="handleCancel(record)">
                  <a style="color: red">撤销</a>
                </a-popconfirm>
              </template>
            </span>
          </a-table>
        </a-tab-pane>
        <a-tab-pane key="2" tab="待审批" v-if="isAdmin">
          <a-table :columns="approvalColumns" :data-source="pendingData" :loading="pendingLoading" :pagination="pendingPagination" @change="handlePendingTableChange" row-key="id">
            <span slot="leaveType" slot-scope="text">
              {{ leaveTypeMap[text] }}
            </span>
            <span slot="status" slot-scope="text">
              <a-tag :color="statusColor[text]">{{ statusMap[text] }}</a-tag>
            </span>
            <span slot="action" slot-scope="text, record">
              <a @click="handleApprove(record, 'approved')">通过</a>
              <a-divider type="vertical" />
              <a @click="handleApprove(record, 'rejected')" style="color: red">拒绝</a>
            </span>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>
    <a-modal title="请假申请" :visible="visible" @ok="handleOk" @cancel="visible = false" :confirm-loading="confirmLoading">
      <a-form :form="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="请假类型">
          <a-select v-decorator="['leaveType', { rules: [{ required: true, message: '请选择请假类型' }] }]">
            <a-select-option value="annual">年假</a-select-option>
            <a-select-option value="sick">病假</a-select-option>
            <a-select-option value="personal">事假</a-select-option>
            <a-select-option value="marriage">婚假</a-select-option>
            <a-select-option value="maternity">产假</a-select-option>
            <a-select-option value="other">其他</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="开始时间">
          <a-date-picker v-decorator="['startDate', { rules: [{ required: true, message: '请选择开始时间' }] }]" style="width: 100%" show-time format="YYYY-MM-DD HH:mm:ss" />
        </a-form-item>
        <a-form-item label="结束时间">
          <a-date-picker v-decorator="['endDate', { rules: [{ required: true, message: '请选择结束时间' }] }]" style="width: 100%" show-time format="YYYY-MM-DD HH:mm:ss" />
        </a-form-item>
        <a-form-item label="请假天数">
          <a-input-number v-decorator="['days', { rules: [{ required: true, message: '请输入天数' }] }]" :min="0.5" :step="0.5" style="width: 100%" />
        </a-form-item>
        <a-form-item label="请假原因">
          <a-textarea v-decorator="['reason', { rules: [{ required: true, message: '请输入请假原因' }] }]" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getLeaveList, applyLeave, approveLeave, deleteLeave } from '../../api'

export default {
  name: 'LeaveManagement',
  data() {
    return {
      columns: [
        { title: '请假类型', dataIndex: 'leave_type', scopedSlots: { customRender: 'leaveType' } },
        { title: '开始时间', dataIndex: 'start_date' },
        { title: '结束时间', dataIndex: 'end_date' },
        { title: '天数', dataIndex: 'days' },
        { title: '原因', dataIndex: 'reason' },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' } },
        { title: '审批人', dataIndex: 'approver_name' },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 80 }
      ],
      approvalColumns: [
        { title: '工号', dataIndex: 'employee_no' },
        { title: '姓名', dataIndex: 'employee_name' },
        { title: '请假类型', dataIndex: 'leave_type', scopedSlots: { customRender: 'leaveType' } },
        { title: '开始时间', dataIndex: 'start_date' },
        { title: '结束时间', dataIndex: 'end_date' },
        { title: '天数', dataIndex: 'days' },
        { title: '原因', dataIndex: 'reason' },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      myData: [],
      pendingData: [],
      myLoading: false,
      pendingLoading: false,
      myPagination: { current: 1, pageSize: 10, total: 0 },
      pendingPagination: { current: 1, pageSize: 10, total: 0 },
      visible: false,
      confirmLoading: false,
      form: this.$form.createForm(this),
      leaveTypeMap: { annual: '年假', sick: '病假', personal: '事假', marriage: '婚假', maternity: '产假', other: '其他' },
      statusMap: { pending: '待审批', approved: '已通过', rejected: '已拒绝' },
      statusColor: { pending: 'orange', approved: 'green', rejected: 'red' }
    }
  },
  computed: {
    isAdmin() {
      return this.$store.getters.isAdmin
    }
  },
  created() {
    this.fetchMyData()
    if (this.isAdmin) {
      this.fetchPendingData()
    }
  },
  methods: {
    async fetchMyData() {
      this.myLoading = true
      try {
        const res = await getLeaveList({ page: this.myPagination.current, pageSize: this.myPagination.pageSize })
        this.myData = res.data.list
        this.myPagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.myLoading = false
      }
    },
    async fetchPendingData() {
      this.pendingLoading = true
      try {
        const res = await getLeaveList({ page: this.pendingPagination.current, pageSize: this.pendingPagination.pageSize, status: 'pending' })
        this.pendingData = res.data.list
        this.pendingPagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.pendingLoading = false
      }
    },
    handleMyTableChange(pagination) {
      this.myPagination.current = pagination.current
      this.fetchMyData()
    },
    handlePendingTableChange(pagination) {
      this.pendingPagination.current = pagination.current
      this.fetchPendingData()
    },
    handleApply() {
      this.visible = true
      this.$nextTick(() => {
        this.form.resetFields()
      })
    },
    handleOk() {
      this.form.validateFields(async (err, values) => {
        if (!err) {
          this.confirmLoading = true
          try {
            await applyLeave({
              ...values,
              startDate: values.startDate.format('YYYY-MM-DD HH:mm:ss'),
              endDate: values.endDate.format('YYYY-MM-DD HH:mm:ss')
            })
            this.$message.success('申请成功')
            this.visible = false
            this.fetchMyData()
          } catch (error) {
            console.error(error)
          } finally {
            this.confirmLoading = false
          }
        }
      })
    },
    async handleApprove(record, status) {
      try {
        await approveLeave(record.id, { status, remark: '' })
        this.$message.success('审批成功')
        this.fetchPendingData()
      } catch (error) {
        console.error(error)
      }
    },
    async handleCancel(record) {
      try {
        await deleteLeave(record.id)
        this.$message.success('撤销成功')
        this.fetchMyData()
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
}
</style>
