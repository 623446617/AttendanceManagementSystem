<template>
  <div class="attendance-rules">
    <a-card title="考勤规则设置">
      <div class="toolbar">
        <a-button type="primary" @click="handleAdd">
          <a-icon type="plus" />新增规则
        </a-button>
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" row-key="id" :pagination="false">
        <span slot="isDefault" slot-scope="text">
          <a-tag :color="text ? 'green' : 'default'">{{ text ? '默认' : '' }}</a-tag>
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
    <a-modal :title="modalTitle" :visible="visible" @ok="handleOk" @cancel="visible = false" :confirm-loading="confirmLoading">
      <a-form :form="form" :label-col="{ span: 8 }" :wrapper-col="{ span: 14 }">
        <a-form-item label="规则名称">
          <a-input v-decorator="['name', { rules: [{ required: true, message: '请输入规则名称' }] }]" />
        </a-form-item>
        <a-form-item label="上班时间">
          <a-time-picker v-decorator="['workStartTime', { rules: [{ required: true, message: '请选择上班时间' }] }]" format="HH:mm" style="width: 100%" />
        </a-form-item>
        <a-form-item label="下班时间">
          <a-time-picker v-decorator="['workEndTime', { rules: [{ required: true, message: '请选择下班时间' }] }]" format="HH:mm" style="width: 100%" />
        </a-form-item>
        <a-form-item label="迟到阈值(分钟)">
          <a-input-number v-decorator="['lateThreshold', { initialValue: 15 }]" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="早退阈值(分钟)">
          <a-input-number v-decorator="['earlyLeaveThreshold', { initialValue: 15 }]" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="旷工阈值(分钟)">
          <a-input-number v-decorator="['absentThreshold', { initialValue: 60 }]" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="工作日">
          <a-checkbox-group v-decorator="['workDays', { initialValue: ['1', '2', '3', '4', '5'] }]">
            <a-checkbox value="0">周日</a-checkbox>
            <a-checkbox value="1">周一</a-checkbox>
            <a-checkbox value="2">周二</a-checkbox>
            <a-checkbox value="3">周三</a-checkbox>
            <a-checkbox value="4">周四</a-checkbox>
            <a-checkbox value="5">周五</a-checkbox>
            <a-checkbox value="6">周六</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item label="设为默认">
          <a-switch v-decorator="['isDefault', { valuePropName: 'checked' }]" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getAttendanceRules, createAttendanceRule, updateAttendanceRule, deleteAttendanceRule } from '../../api'

export default {
  name: 'AttendanceRules',
  data() {
    return {
      columns: [
        { title: '规则名称', dataIndex: 'name' },
        { title: '上班时间', dataIndex: 'work_start_time' },
        { title: '下班时间', dataIndex: 'work_end_time' },
        { title: '迟到阈值', dataIndex: 'late_threshold', customRender: text => `${text}分钟` },
        { title: '早退阈值', dataIndex: 'early_leave_threshold', customRender: text => `${text}分钟` },
        { title: '旷工阈值', dataIndex: 'absent_threshold', customRender: text => `${text}分钟` },
        { title: '默认', dataIndex: 'is_default', scopedSlots: { customRender: 'isDefault' } },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      data: [],
      loading: false,
      visible: false,
      confirmLoading: false,
      editMode: false,
      editId: null,
      form: this.$form.createForm(this)
    }
  },
  computed: {
    modalTitle() {
      return this.editMode ? '编辑规则' : '新增规则'
    }
  },
  created() {
    this.fetchData()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const res = await getAttendanceRules()
        this.data = res.data
      } catch (error) {
        console.error(error)
      } finally {
        this.loading = false
      }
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
          name: record.name,
          workStartTime: this.$moment(record.work_start_time, 'HH:mm'),
          workEndTime: this.$moment(record.work_end_time, 'HH:mm'),
          lateThreshold: record.late_threshold,
          earlyLeaveThreshold: record.early_leave_threshold,
          absentThreshold: record.absent_threshold,
          workDays: record.work_days.split(','),
          isDefault: !!record.is_default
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
              workStartTime: values.workStartTime.format('HH:mm'),
              workEndTime: values.workEndTime.format('HH:mm'),
              workDays: values.workDays.join(',')
            }
            if (this.editMode) {
              await updateAttendanceRule(this.editId, data)
            } else {
              await createAttendanceRule(data)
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
        await deleteAttendanceRule(record.id)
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
}
</style>
