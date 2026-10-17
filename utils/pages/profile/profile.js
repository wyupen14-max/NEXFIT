const { getReadyState, updateState, todayKey } = require('../../utils/store');
const { bmr, dailyTarget } = require('../../utils/energy');
Page({
  data: { form: {}, sexOptions: ['女', '男'], goalOptions: ['减脂', '维持', '增肌'], weightInput: '' },
  onShow() { this.refresh(); },
  async refresh() {
    const s = await getReadyState();
    if (!s.profile) return wx.redirectTo({ url: '/pages/onboarding/onboarding' });
    const weights = s.weights || [];
    this.setData({ form: { ...s.profile }, bmr: bmr(s.profile), tdee: Math.round(bmr(s.profile) * 1.4), latestWeight: weights.length ? weights[weights.length - 1].weight : s.profile.weight, weightInput: String(s.profile.weight) });
  },
  input(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); this.updateEstimate(); },
  chooseSex(e) { this.setData({ 'form.sex': e.currentTarget.dataset.value }); this.updateEstimate(); },
  chooseGoal(e) { this.setData({ 'form.goal': e.currentTarget.dataset.value }); this.updateEstimate(); },
  updateEstimate() { const f = this.data.form; if (Number(f.weight) && Number(f.height) && Number(f.age)) this.setData({ bmr: bmr(f), tdee: Math.round(bmr(f) * 1.4) }); },
  saveProfile() {
    const f = this.data.form;
    if (![f.age, f.height, f.weight].every(v => Number(v) > 0)) return wx.showToast({ title: '请填写有效的年龄、身高、体重', icon: 'none' });
    const profile = { ...f, age: Number(f.age), height: Number(f.height), weight: Number(f.weight), bodyFat: Number(f.bodyFat) || 0 };
    updateState(s => { s.profile = profile; });
    this.refresh(); wx.showToast({ title: `目标摄入约 ${dailyTarget(profile)} kcal` });
  },
  inputWeight(e) { this.setData({ weightInput: e.detail.value }); },
  saveWeight() {
    const weight = Number(this.data.weightInput);
    if (!(weight > 0 && weight < 500)) return wx.showToast({ title: '请输入有效体重', icon: 'none' });
    updateState(s => { const row = { date: todayKey(), weight }; s.weights = [...(s.weights || []).filter(x => x.date !== row.date), row].sort((a, b) => a.date.localeCompare(b.date)); s.profile.weight = weight; });
    this.refresh(); wx.showToast({ title: '体重已记录' });
  }
});
