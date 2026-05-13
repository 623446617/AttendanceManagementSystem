<template>
  <div class="department-management">
    <a-card title="部门管理">
      <div class="toolbar">
        <a-button type="primary" @click="handleAdd(null)">
          <a-icon type="plus" />新增部门
        </a-button>
      </div>
      <a-table :columns="columns" :data-source="data" :loading="loading" row-key="id" :pagination="false" default-expand-all-rows>
        <span slot="action" slot-scope="text, record">
          <a @click="handleAdd(record)">添加子部门</a>
          <a-divider type="vertical" />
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
        <a-form-item label="部门名称">
          <a-input v-decorator="['name', { rules: [{ required: true, message: '请输入部门名称' }] }]" />
        </a-form-item>
        <a-form-item label="上级部门">
          <a-tree-select
            v-decorator="['parentId']"
            :tree-data="treeData"
            placeholder="请选择上级部门"
            allow-clear
            tree-default-expand-all
          />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-decorator="['sortOrder', { initialValue: 0 }]" :min="0" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-decorator="['description']" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getDepartmentTree, createDepartment, updateDepartment, deleteDepartment } from '../../api'

export default {
  name: 'DepartmentManagement',
  data() {
    return {
      columns: [
        { title: '部门名称', dataIndex: 'name' },
        { title: '排序', dataIndex: 'sort_order' },
        { title: '描述', dataIndex: 'description' },
        { title: '操作', scopedSlots: { customRender: 'action' }, width: 200 }
      ],
      data: [],
      treeData: [],
      loading: false,
      visible: false,
      confirmLoading: false,
      editMode: false,
      editId: null,
      parentId: null,
      form: this.$form.createForm(this)
    }
  },
  computed: {
    modalTitle() {
      return this.editMode ? '编辑部门' : '新增部门'
    }
  },
  created() {
    this.fetchData()
  },
  methods: {
    async fetchData() {
      this.loading = true
      try {
        const res = await getDepartmentTree()
        this.data = res.data
        this.treeData = this.buildTreeData(res.data)
      } catch (error) {
        console.error(error)
      } finally {
        this.loading = false
      }
    },
    buildTreeData(data) {
      return data.map(item => ({
        key: item.id,
        value: item.id,
        title: item.name,
        children: item.children ? this.buildTreeData(item.children) : []
      }))
    },
    handleAdd(record) {
      this.editMode = false
      this.editId = null
      this.parentId = record?.id || null
      this.visible = true
      this.$nextTick(() => {
        this.form.resetFields()
        this.form.setFieldsValue({ parentId: this.parentId })
      })
    },
    handleEdit(record) {
      this.editMode = true
      this.editId = record.id
      this.visible = true
      this.$nextTick(() => {
        this.form.setFieldsValue({
          name: record.name,
          parentId: record.parent_id,
          sortOrder: record.sort_order,
          description: record.description
        })
      })
    },
    handleOk() {
      this.form.validateFields(async (err, values) => {
        if (!err) {
          this.confirmLoading = true
          try {
            if (this.editMode) {
              await updateDepartment(this.editId, values)
            } else {
              await createDepartment(values)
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
        await deleteDepartment(record.id)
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
