<template>
  <div class="dashboard">
    <a-row :gutter="16" style="margin-bottom: 16px">
      <a-col :span="6">
        <a-card>
          <a-statistic title="员工总数" :value="overview.totalEmployees || 0">
            <template slot="prefix">
              <a-icon type="team" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="迟到次数" :value="overview.lateCount || 0" :value-style="{ color: '#cf1322' }">
            <template slot="prefix">
              <a-icon type="clock-circle" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="早退次数" :value="overview.earlyLeaveCount || 0" :value-style="{ color: '#faad14' }">
            <template slot="prefix">
              <a-icon type="logout" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card>
          <a-statistic title="旷工次数" :value="overview.absentCount || 0" :value-style="{ color: '#cf1322' }">
            <template slot="prefix">
              <a-icon type="stop" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>
    <a-row :gutter="16">
      <a-col :span="12">
        <a-card title="今日打卡">
          <div class="clock-panel">
            <div class="time">{{ currentTime }}</div>
            <div class="date">{{ currentDate }}</div>
            <div class="status" v-if="todayClock.length > 0">
              <a-tag color="green" v-for="record in todayClock" :key="record.id">
                {{ record.type === 'in' ? '上班打卡' : '下班打卡' }}: {{ $moment(record.clock_time).format('HH:mm:ss') }}
              </a-tag>
            </div>
            <div class="actions">
              <a-button type="primary" size="large" @click="handleClock('in')" :disabled="hasClockIn">
                上班打卡
              </a-button>
              <a-button type="primary" size="large" @click="handleClock('out')" :disabled="hasClockOut">
                下班打卡
              </a-button>
            </div>
          </div>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card title="快捷操作">
          <a-row :gutter="[16, 16]">
            <a-col :span="8">
              <a-card hoverable @click="$router.push('/leave')">
                <a-statistic title="请假申请" :value="overview.leaveCount || 0">
                  <template slot="prefix"><a-icon type="solution" /></template>
                </a-statistic>
              </a-card>
            </a-col>
            <a-col :span="8">
              <a-card hoverable @click="$router.push('/overtime')">
                <a-statistic title="加班申请" :value="overview.overtimeHours || 0" suffix="小时">
                  <template slot="prefix"><a-icon type="thunderbolt" /></template>
                </a-statistic>
              </a-card>
            </a-col>
            <a-col :span="8">
              <a-card hoverable @click="$router.push('/monthly')">
                <a-statistic title="本月出勤" :value="overview.attendedCount || 0" suffix="天">
                  <template slot="prefix"><a-icon type="calendar" /></template>
                </a-statistic>
              </a-card>
            </a-col>
          </a-row>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import { getReportOverview, getTodayClock, clockIn } from '../api'

export default {
  name: 'Dashboard',
  data() {
    return {
      currentTime: '',
      currentDate: '',
      overview: {},
      todayClock: [],
      timer: null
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
    this.fetchOverview()
    this.fetchTodayClock()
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
    async fetchOverview() {
      try {
        const res = await getReportOverview()
        this.overview = res.data
      } catch (error) {
        console.error(error)
      }
    },
    async fetchTodayClock() {
      try {
        const res = await getTodayClock()
        this.todayClock = res.data
      } catch (error) {
        console.error(error)
      }
    },
    async handleClock(type) {
      try {
        await clockIn({ type })
        this.$message.success('打卡成功')
        this.fetchTodayClock()
      } catch (error) {
        console.error(error)
      }
    }
  }
}
</script>

<style scoped>
.clock-panel {
  text-align: center;
  padding: 20px;
}
.time {
  font-size: 48px;
  font-weight: bold;
  color: #1890ff;
}
.date {
  font-size: 16px;
  color: #666;
  margin: 10px 0;
}
.status {
  margin: 20px 0;
}
.actions {
  margin-top: 20px;
}
.actions .ant-btn {
  margin: 0 10px;
}
</style>
