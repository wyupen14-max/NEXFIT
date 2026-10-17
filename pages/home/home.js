const { getReadyState, todayKey } = require('../../utils/store');
const { bmr } = require('../../utils/energy');
Page({
  onShow() { this.refresh(); },
  async refresh() {
    const s = await getReadyState();
    if (!s.profile) return wx.redirectTo({ url: '/pages/onboarding/onboarding' });
    const today = todayKey();
    const meals = s.meals.filter(x => x.date === today);
    const workouts = s.workouts.filter(x => x.date === today);
    const intake = meals.reduce((n, x) => n + Number(x.kcal || 0), 0);
    const burn = workouts.reduce((n, x) => n + Number(x.kcal || 0), 0);
    const macros = meals.reduce((a, x) => ({ c: a.c + Number(x.c || 0), p: a.p + Number(x.p || 0), f: a.f + Number(x.f || 0) }), { c: 0, p: 0, f: 0 });
    const basal = bmr(s.profile);
    const balance = intake - basal - burn;
    const timeline = [...meals.map(x => {
      const names = x.items && x.items.length ? x.items.map(item => item.name).join('、') : x.name;
      const subtitle = x.items && x.items.length ? `${x.items.length} 种食材 · 共 ${x.grams}g` : `${x.amount} ${x.unit || '份'} · ${x.grams}g`;
      return { id: x.id, type: 'meal', title: `${x.meal} · ${names}`, subtitle, value: `+${x.kcal} kcal` };
    }), ...workouts.map(x => ({ id: x.id, type: 'workout', title: x.title, subtitle: `${x.sets} 组 · 容量 ${x.volume} kg`, value: `−${x.kcal} kcal` }))].sort((a, b) => b.id.localeCompare(a.id));
    const d = new Date();
    this.setData({ todayLabel: `${d.getMonth() + 1}月${d.getDate()}日 · ${['周日','周一','周二','周三','周四','周五','周六'][d.getDay()]}`, goal: s.profile.goal, intake, burn, bmr: basal, balance, balanceType: balance < 0 ? '能量缺口' : balance > 0 ? '能量盈余' : '基本平衡', macros: { c: Math.round(macros.c), p: Math.round(macros.p), f: Math.round(macros.f) }, timeline, mealCount: meals.length, workoutCount: workouts.length });
  },
  goDiet() { wx.navigateTo({ url: '/pages/diet/diet' }); },
  goWorkout() { wx.navigateTo({ url: '/pages/workout/workout' }); }
});
