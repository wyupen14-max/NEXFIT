const { getReadyState, updateState, todayKey } = require('../../utils/store');
Page({
  async onLoad() {
    const state = await getReadyState();
    if (state.profile) wx.switchTab({ url: '/pages/home/home' });
  },
  data: { sexOptions: ['女', '男'], goalOptions: ['减脂', '维持', '增肌'], form: { sex: '女', age: '', height: '', weight: '', bodyFat: '', goal: '减脂' } },
  input(e) { this.setData({ [`form.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  chooseSex(e) { this.setData({ 'form.sex': e.currentTarget.dataset.value }); },
  chooseGoal(e) { this.setData({ 'form.goal': e.currentTarget.dataset.value }); },
  submit() {
    const f = this.data.form;
    if (![f.age, f.height, f.weight].every(v => Number(v) > 0)) return wx.showToast({ title: '请填写年龄、身高和体重', icon: 'none' });
    updateState(s => { s.profile = { ...f, age: Number(f.age), height: Number(f.height), weight: Number(f.weight), bodyFat: Number(f.bodyFat) || 0 }; s.onboarded = true; s.weights = [{ date: todayKey(), weight: Number(f.weight) }]; });
    wx.switchTab({ url: '/pages/home/home' });
  }
});
