const { getReadyState, updateState, todayKey } = require('../../utils/store');
const { actions } = require('../../utils/data');
const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const templates = [
  { name: '每周三练 · 全身', days: 3, description: '周一、周三、周五练全身，其他时间休息', map: { 0: '全身训练', 2: '全身训练', 4: '全身训练' } },
  { name: '每周四练 · 上下肢', days: 4, description: '上肢、下肢交替，留出恢复时间', map: { 0: '上肢训练', 1: '下肢训练', 3: '上肢训练', 5: '下肢训练' } },
  { name: '每周五练 · 分化训练', days: 5, description: '胸、背、腿、肩臂分日练习', map: { 0: '胸部训练', 1: '背部训练', 2: '腿部训练', 3: '肩部训练', 4: '手臂与核心' } }
];
Page({
  onShow() { this.refresh(); },
  async refresh() {
    const s = await getReadyState();
    const now = new Date();
    const mondayOffset = (now.getDay() + 6) % 7;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset);
    const todayIndex = mondayOffset;
    const plan = s.plan || null;
    const workoutsToday = (s.workouts || []).filter(x => x.date === todayKey());
    const days = weekdays.map((name, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); const key = todayKey(d); const done = (s.workouts || []).some(x => x.date === key); return { name, key, mark: plan && plan.map && plan.map[i] ? '练' : '休', plan: plan && plan.map && plan.map[i] ? plan.map[i] : '休息', done }; });
    const todayPlan = plan && plan.map && plan.map[todayIndex] ? plan.map[todayIndex] : '';
    const suggestionMap = { '全身训练': '杠铃深蹲', '上肢训练': '杠铃卧推', '下肢训练': '杠铃深蹲', '胸部训练': '杠铃卧推', '背部训练': '杠铃划船', '腿部训练': '杠铃深蹲', '肩部训练': '哑铃推举', '手臂与核心': '杠铃弯举' };
    const weekEditor = weekdays.map((name, index) => ({ name, index, active: !!(plan && plan.map && plan.map[index]), content: plan && plan.map && plan.map[index] || '' }));
    this.setData({ days, templates, planName: plan && plan.name || '', todayName: weekdays[todayIndex], todayPlan, todayDone: workoutsToday.length > 0, suggestion: suggestionMap[todayPlan] || '杠铃深蹲', weekEditor, customEditing: !!(plan && plan.name === '自定义计划'), frequency: weekEditor.filter(x => x.active).length });
  },
  applyTemplate(e) {
    const t = templates[Number(e.currentTarget.dataset.index)];
    updateState(s => { s.plan = { name: t.name, map: t.map }; });
    this.refresh();
    wx.showToast({ title: '周计划已套用' });
  },
  toggleCustomEditor() { this.setData({ customEditing: !this.data.customEditing }); },
  toggleWeek(e) {
    const i = Number(e.currentTarget.dataset.index);
    const active = !this.data.weekEditor[i].active;
    this.setData({ [`weekEditor[${i}].active`]: active, frequency: this.data.frequency + (active ? 1 : -1) });
  },
  editWeekContent(e) { this.setData({ [`weekEditor[${e.currentTarget.dataset.index}].content`]: e.detail.value }); },
  saveCustomPlan() {
    const selected = this.data.weekEditor.filter(x => x.active);
    if (!selected.length) return wx.showToast({ title: '至少选择一个训练日', icon: 'none' });
    const map = {};
    selected.forEach(x => { map[x.index] = x.content.trim() || '自选训练'; });
    updateState(s => { s.plan = { name: '自定义计划', map }; });
    this.refresh();
    wx.showToast({ title: `已保存，每周训练 ${selected.length} 天` });
  },
  startPlan() {
    const plan = this.data.todayPlan;
    const found = actions.find(x => plan.includes(x.name));
    const action = found ? found.name : this.data.suggestion;
    wx.navigateTo({ url: `/pages/workout/workout?action=${encodeURIComponent(action)}&plan=${encodeURIComponent(plan)}` });
  }
});
