const { actions } = require('../../utils/data');
const { getState, getReadyState, updateState, todayKey } = require('../../utils/store');
const { workoutKcal } = require('../../utils/energy');
const DRAFT = 'fit_mvp_workout_draft';
Page({
  data: { parts: ['全部', '胸', '背', '腿', '肩', '臂', '核心', '有氧'], part: '全部', query: '', action: {}, visibleActions: [], sets: [], volume: 0, burn: 0, saving: false },
  async onLoad(options) {
    await getReadyState();
    this.filter();
    if (options.plan) this.setData({ plannedText: decodeURIComponent(options.plan) });
    const draft = wx.getStorageSync(DRAFT);
    if (draft && draft.sets) this.setData(draft, () => this.calculate());
    if (options.action) {
      const name = decodeURIComponent(options.action);
      const item = actions.find(x => x.name === name);
      if (item) this.selectAction(item);
    }
    if (!this.data.action.name) this.selectAction(actions[0]);
  },
  onUnload() { this.persistDraft(); },
  choosePart(e) { this.setData({ part: e.currentTarget.dataset.value }); this.filter(); },
  search(e) { this.setData({ query: e.detail.value }); this.filter(); },
  filter() {
    const q = this.data.query.trim();
    this.setData({ visibleActions: actions.map((x, index) => ({ ...x, index })).filter(x => (this.data.part === '全部' || x.part === this.data.part) && (!q || x.name.includes(q))) });
  },
  chooseAction(e) { this.selectAction(actions[Number(e.currentTarget.dataset.index)]); },
  selectAction(item) {
    const s = getState();
    const previous = [...(s.workouts || [])].reverse().find(w => w.title === item.name);
    const sets = previous ? previous.rows.map(x => ({ ...x, done: false })) : Array.from({ length: 3 }, () => ({ weight: '', reps: '10', done: false }));
    this.setData({ action: item, sets }, () => { this.calculate(); this.persistDraft(); });
  },
  editSet(e) {
    const i = Number(e.currentTarget.dataset.index), key = e.currentTarget.dataset.key;
    const sets = this.data.sets.map((x, n) => n === i ? { ...x, [key]: e.detail.value } : x);
    this.setData({ sets }, () => { this.calculate(); this.persistDraft(); });
  },
  toggleDone(e) { const i = Number(e.currentTarget.dataset.index); const sets = this.data.sets.map((x, n) => n === i ? { ...x, done: !x.done } : x); this.setData({ sets }, () => { this.calculate(); this.persistDraft(); }); },
  addSet() { const last = this.data.sets[this.data.sets.length - 1] || { weight: '', reps: '10' }; const sets = [...this.data.sets, { weight: last.weight, reps: last.reps, done: false }]; this.setData({ sets }, () => { this.calculate(); this.persistDraft(); }); },
  calculate() {
    const active = this.data.sets.filter(x => x.done);
    const volume = Math.round(active.reduce((n, x) => n + Number(x.weight || 0) * Number(x.reps || 0), 0));
    const weight = Number(getState().profile && getState().profile.weight) || 65;
    this.setData({ volume, burn: workoutKcal(weight, active.length) });
  },
  persistDraft() { if (this.data.action.name) wx.setStorageSync(DRAFT, { action: this.data.action, sets: this.data.sets, part: this.data.part, query: this.data.query }); },
  save() {
    if (this.data.saving) return;
    const rows = this.data.sets.filter(x => x.done && Number(x.reps) > 0);
    if (!this.data.action.name || !rows.length) return wx.showToast({ title: '至少完成一组训练', icon: 'none' });
    this.setData({ saving: true });
    const s = getState();
    const row = { id: `${Date.now()}`, date: todayKey(), title: this.data.action.name, sets: rows.length, rows, volume: Math.round(rows.reduce((n, x) => n + Number(x.weight || 0) * Number(x.reps || 0), 0)), kcal: workoutKcal(Number(s.profile && s.profile.weight) || 65, rows.length) };
    updateState(state => { state.workouts = [...(state.workouts || []), row]; });
    wx.removeStorageSync(DRAFT);
    wx.showToast({ title: '训练已保存' });
    setTimeout(() => wx.navigateBack(), 300);
  }
});
