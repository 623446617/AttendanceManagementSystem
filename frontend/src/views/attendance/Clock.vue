<template>
  <div class="clock">
    <a-card title="打卡">
      <div class="clock-panel">
        <div class="time">{{ currentTime }}</div>
        <div class="date">{{ currentDate }}</div>
        <div class="status" v-if="todayClock.length > 0">
          <a-tag color="green" v-for="record in todayClock" :key="record.id">
            {{ record.type === 'in' ? '上班打卡' : '下班打卡' }}: {{ $moment(record.clock_time).format('HH:mm:ss') }}
            <span v-if="record.status === 'late'">(迟到)</span>
            <span v-if="record.status === 'early'">(早退)</span>
          </a-tag>
        </div>
        <div class="actions">
          <a-button type="primary" size="large" @click="handleClock('in')" :disabled="hasClockIn" :loading="clockLoading">
            <a-icon type="clock-circle" />上班打卡
          </a-button>
          <a-button type="primary" size="large" @click="handleClock('out')" :disabled="hasClockOut" :loading="clockLoading">
            <a-icon type="clock-circle" />下班打卡
          </a-button>
        </div>
      </div>
    </a-card>
    <a-card title="打卡记录" style="margin-top: 16px">
      <a-table :columns="columns" :data-source="records" :loading="recordsLoading" :pagination="pagination" @change="handleTableChange" row-key="id">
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
import { clockIn, getTodayClock, getClockRecords } from '../../api'

export default {
  name: 'Clock',
  data() {
    return {
      currentTime: '',
      currentDate: '',
      todayClock: [],
      records: [],
      loading: false,
      clockLoading: false,
      recordsLoading: false,
      timer: null,
      pagination: { current: 1, pageSize: 10, total: 0 },
      columns: [
        { title: '日期', dataIndex: 'clock_date' },
        { title: '时间', dataIndex: 'clock_time', customRender: text => this.$moment(text).format('HH:mm:ss') },
        { title: '类型', dataIndex: 'type', scopedSlots: { customRender: 'type' } },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' } },
        { title: '位置', dataIndex: 'location' }
      ],
      statusMap: { normal: '正常', late: '迟到', early: '早退', supplement: '补卡' },
      statusColor: { normal: 'green', late: 'red', early: 'orange', supplement: 'blue' }
    }
  },
  computed: {
    hasClockIn() {
      return this.todayClock.some(r => r.type === 'in')
    },
    hasClockOut() {
      return this.todayClock.some(r => r.type === 'out')
    }
  },
  created() {
    this.updateTime()
    this.timer = setInterval(this.updateTime, 1000)
    this.fetchTodayClock()
    this.fetchRecords()
  },
  beforeDestroy() {
    if (this.timer) {
      clearInterval(this.timer)
    }
  },
  methods: {
    updateTime() {
      this.currentTime = this.$moment().format('HH:mm:ss')
      this.currentDate = this.$moment().format('YYYY年MM月DD日 dddd')
    },
    async fetchTodayClock() {
      try {
        const res = await getTodayClock()
        this.todayClock = res.data
      } catch (error) {
        console.error(error)
      }
    },
    async fetchRecords() {
      this.recordsLoading = true
      try {
        const res = await getClockRecords({ page: this.pagination.current, pageSize: this.pagination.pageSize })
        this.records = res.data.list
        this.pagination.total = res.data.total
      } catch (error) {
        console.error(error)
      } finally {
        this.recordsLoading = false
      }
    },
    handleTableChange(pagination) {
      this.pagination.current = pagination.current
      this.fetchRecords()
    },
    async handleClock(type) {
      this.clockLoading = true
      try {
        await clockIn({ type })
        this.$message.success('打卡成功')
        this.fetchTodayClock()
        this.fetchRecords()
      } catch (error) {
        console.error(error)
      } finally {
        this.clockLoading = false
      }
    }
  }
}
</script>

<style scoped>
.clock-panel {
  text-align: center;
  padding: 40px;
}
.time {
  font-size: 64px;
  font-weight: bold;
  color: #1890ff;
}
.date {
  font-size: 18px;
  color: #666;
  margin: 16px 0;
}
.status {
  margin: 24px 0;
}
.actions {
  margin-top: 24px;
}
.actions .ant-btn {
  margin: 0 16px;
  width: 150px;
  height: 50px;
  font-size: 16px;
}
</style>
