const { foods } = require('../../utils/data');
const { getState, getReadyState, updateState, todayKey } = require('../../utils/store');
const round1 = n => Math.round(Number(n || 0) * 10) / 10;
Page({
  data: { mealOptions: ['早餐', '午餐', '晚餐', '加餐'], categories: ['全部', '主食', '肉蛋', '蔬菜', '外食', '自定义'], meal: '午餐', category: '全部', query: '', selected: {}, grams: '', manualKcal: '', showCustom: false, customForm: { name: '', grams: '100', kcal: '', c: '', p: '', f: '' }, preview: { kcal: 0, c: 0, p: 0, f: 0 }, visibleFoods: [], cartItems: [], cartKcal: 0, saving: false },
  async onLoad() { await getReadyState(); this.filter(); },
  chooseMeal(e) { this.setData({ meal: e.currentTarget.dataset.value }); },
  chooseCategory(e) { this.setData({ category: e.currentTarget.dataset.value }); this.filter(); },
  search(e) { this.setData({ query: e.detail.value }); this.filter(); },
  filter() {
    const q = this.data.query.trim();
    const allFoods = [...foods, ...(getState().customFoods || [])];
    this.setData({ visibleFoods: allFoods.map((x, index) => ({ ...x, index, cartCount: (this.data.cartItems.find(row => row.name === x.name) || {}).amount || 0 })).filter(x => (this.data.category === '全部' || x.group === this.data.category) && (!q || x.name.includes(q))) });
  },
  selectFood(e) {
    const allFoods = [...foods, ...(getState().customFoods || [])];
    const item = allFoods[Number(e.currentTarget.dataset.index)];
    this.setData({ selected: item, grams: String(item.grams), manualKcal: '' });
    this.calculate(item.grams);
  },
  quickAddFood(e) {
    const allFoods = [...foods, ...(getState().customFoods || [])];
    const food = allFoods[Number(e.currentTarget.dataset.index)];
    if (!food) return;
    const serving = { id: `${Date.now()}`, name: food.name, amount: 1, unit: food.unit, grams: food.grams, kcal: food.kcal, c: food.c, p: food.p, f: food.f, servingGrams: food.grams, servingKcal: food.kcal, servingC: food.c, servingP: food.p, servingF: food.f };
    this.appendCartItem(serving);
    wx.showToast({ title: `${food.name} × 1 已加入` });
  },
  appendCartItem(item) {
    const cartItems = [...this.data.cartItems];
    const existing = cartItems.findIndex(row => row.name === item.name);
    if (existing >= 0) {
      const row = cartItems[existing];
      cartItems[existing] = {
        ...row,
        amount: round1(Number(row.amount || 0) + Number(item.amount || 0)),
        grams: Math.round(row.grams + item.grams),
        kcal: Math.round(row.kcal + item.kcal),
        c: round1(row.c + item.c),
        p: round1(row.p + item.p),
        f: round1(row.f + item.f)
      };
    } else cartItems.push(item);
    this.setData({ cartItems, cartKcal: Math.round(cartItems.reduce((sum, entry) => sum + entry.kcal, 0)) });
    this.filter();
  },
  quickRemoveFood(e) {
    const allFoods = [...foods, ...(getState().customFoods || [])];
    const food = allFoods[Number(e.currentTarget.dataset.index)];
    if (!food) return;
    const cartItems = [...this.data.cartItems];
    const index = cartItems.findIndex(row => row.name === food.name);
    if (index < 0) return;
    const row = cartItems[index];
    const gramsStep = Number(row.servingGrams || food.grams);
    const amountStep = 1;
    if (Number(row.amount) <= amountStep) cartItems.splice(index, 1);
    else cartItems[index] = {
      ...row,
      amount: round1(Number(row.amount) - amountStep),
      grams: Math.max(0, Math.round(row.grams - gramsStep)),
      kcal: Math.max(0, Math.round(row.kcal - Number(row.servingKcal || food.kcal))),
      c: Math.max(0, round1(row.c - Number(row.servingC || food.c))),
      p: Math.max(0, round1(row.p - Number(row.servingP || food.p))),
      f: Math.max(0, round1(row.f - Number(row.servingF || food.f)))
    };
    this.setData({ cartItems, cartKcal: Math.round(cartItems.reduce((sum, item) => sum + item.kcal, 0)) });
    this.filter();
  },
  toggleCustom() { this.setData({ showCustom: !this.data.showCustom }); },
  inputCustom(e) { this.setData({ [`customForm.${e.currentTarget.dataset.key}`]: e.detail.value }); },
  addCustomFood() {
    const f = this.data.customForm;
    if (!f.name.trim() || !(Number(f.kcal) > 0) || !(Number(f.grams) > 0)) return wx.showToast({ title: '请填写名称、重量和热量', icon: 'none' });
    const item = { name: f.name.trim(), group: '自定义', unit: '份', grams: Number(f.grams), kcal: Number(f.kcal), c: Number(f.c) || 0, p: Number(f.p) || 0, f: Number(f.f) || 0 };
    updateState(s => { const list = s.customFoods || []; s.customFoods = [...list.filter(x => x.name !== item.name), item]; });
    this.setData({ category: '全部', query: '', selected: item, grams: String(item.grams), manualKcal: '', showCustom: false, customForm: { name: '', grams: '100', kcal: '', c: '', p: '', f: '' } });
    this.filter(); this.calculate(item.grams);
    wx.showToast({ title: '已加入自定义食材' });
  },
  inputGrams(e) { this.setData({ grams: e.detail.value }); this.calculate(Number(e.detail.value)); },
  inputManual(e) {
    const value = e.detail.value;
    if (Number(value) > 0) {
      this.setData({ manualKcal: value, 'preview.kcal': Math.round(Number(value)) });
    } else {
      this.setData({ manualKcal: value });
      if (this.data.selected.name) this.calculate(Number(this.data.grams));
      else this.setData({ 'preview.kcal': 0 });
    }
  },
  calculate(g) {
    const x = this.data.selected;
    if (!x.name) return;
    const r = Number(g || 0) / x.grams;
    const manual = Number(this.data.manualKcal);
    this.setData({ preview: { kcal: manual > 0 ? Math.round(manual) : Math.round(x.kcal * r), c: Math.round(x.c * r * 10) / 10, p: Math.round(x.p * r * 10) / 10, f: Math.round(x.f * r * 10) / 10 } });
  },
  addToMeal() {
    const x = this.data.selected;
    const manual = Number(this.data.manualKcal);
    if (!x.name && !(manual > 0)) return wx.showToast({ title: '先选择食物或填写卡路里', icon: 'none' });
    if (x.name && !(Number(this.data.grams) > 0) && !(manual > 0)) return wx.showToast({ title: '请输入有效重量', icon: 'none' });
    const amount = x.name ? round1(Math.max(0.1, Number(this.data.grams) / x.grams)) : 1;
    const kcal = manual > 0 ? Math.round(manual) : Math.round(this.data.preview.kcal);
    const row = {
      id: `${Date.now()}-${this.data.cartItems.length}`,
      name: x.name || '自定义热量',
      amount,
      unit: x.name ? x.unit : '份',
      grams: Math.round(Number(this.data.grams) || 0),
      kcal,
      c: round1(this.data.preview.c || 0),
      p: round1(this.data.preview.p || 0),
      f: round1(this.data.preview.f || 0),
      servingGrams: x.grams || 0,
      servingKcal: x.name ? x.kcal : kcal,
      servingC: x.name ? x.c : 0,
      servingP: x.name ? x.p : 0,
      servingF: x.name ? x.f : 0
    };
    this.appendCartItem(row);
    this.setData({ selected: {}, grams: '', manualKcal: '', preview: { kcal: 0, c: 0, p: 0, f: 0 } });
    wx.showToast({ title: `已加入本餐（${this.data.cartItems.length}项）` });
  },
  removeCartItem(e) {
    const cartItems = this.data.cartItems.filter((_, i) => i !== Number(e.currentTarget.dataset.index));
    this.setData({ cartItems, cartKcal: Math.round(cartItems.reduce((sum, item) => sum + item.kcal, 0)) });
    this.filter();
  },
  save() {
    if (this.data.saving) return;
    const items = this.data.cartItems;
    if (!items.length) return wx.showToast({ title: '先把食材加入本餐', icon: 'none' });
    this.setData({ saving: true });
    const row = {
      id: `${Date.now()}`, date: todayKey(), meal: this.data.meal, items,
      name: items.map(x => x.name).join('、'), amount: items.length, unit: '种', grams: Math.round(items.reduce((sum, x) => sum + x.grams, 0)),
      kcal: Math.round(items.reduce((sum, x) => sum + x.kcal, 0)), c: round1(items.reduce((sum, x) => sum + x.c, 0)), p: round1(items.reduce((sum, x) => sum + x.p, 0)), f: round1(items.reduce((sum, x) => sum + x.f, 0))
    };
    updateState(s => { s.meals = [...(s.meals || []), row]; });
    wx.showToast({ title: `本餐已保存 · ${row.kcal} kcal` });
    setTimeout(() => wx.navigateBack(), 400);
  }
});
