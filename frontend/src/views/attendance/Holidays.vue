<template>
  <div class="holidays">
    <a-card title="节假日设置">
      <div class="toolbar">
        <a-button type="primary" @click="handleAdd">
          <a-icon type="plus" />新增节假日
        </a-button>
        <a-year-picker v-model="year" placeholder="选择年份" style="margin-left: 16px" @change="fetchData" />
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" row-key="id" :pagination="false">
        <span slot="type" slot-scope="text">
          <a-tag :color="text === 'holiday' ? 'red' : 'blue'">{{ text === 'holiday' ? '节假日' : '工作日' }}</a-tag>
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
      <a-form :form="form" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="名称">
          <a-input v-decorator="['name', { rules: [{ required: true, message: '请输入名称' }] }]" />
        </a-form-item>
        <a-form-item label="日期">
          <a-date-picker v-decorator="['date', { rules: [{ required: true, message: '请选择日期' }] }]" style="width: 100%" />
        </a-form-item>
        <a-form-item label="类型">
          <a-select v-decorator="['type', { initialValue: 'holiday' }]">
            <a-select-option value="holiday">节假日</a-select-option>
            <a-select-option value="workday">工作日</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-decorator="['description']" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getHolidays, createHoliday, updateHoliday, deleteHoliday } from '../../api'

export default {
  name: 'Holidays',
  data() {
    return {
      columns: [
        { title: '名称', dataIndex: 'name' },
        { title: '日期', dataIndex: 'date' },
        { title: '类型', dataIndex: 'type', scopedSlots: { customRender: 'type' } },
        { title: '描述', dataIndex: 'description' },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 120 }
      ],
      data: [],
      loading: false,
      visible: false,
      confirmLoading: false,
      editMode: false,
      editId: null,
      year: this.$moment().format('YYYY'),
      form: this.$form.createForm(this)
    }
  },
  computed: {
    modalTitle() {
      return this.editMode ? '编辑节假日' : '新增节假日'
    }
  },
  created() {
    this.fetchData()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const res = await getHolidays({ year: this.year })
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
          date: this.$moment(record.date),
          type: record.type,
          description: record.description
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
              date: values.date.format('YYYY-MM-DD')
            }
            if (this.editMode) {
              await updateHoliday(this.editId, data)
            } else {
              await createHoliday(data)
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
        await deleteHoliday(record.id)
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
