App({
  onLaunch() {
    const { initCloud } = require('./utils/store');
    initCloud('cloud1-d1gb9typ31a0739bc');
    const state = wx.getStorageSync('fit_mvp_state') || {};
    if (state.profile && !state.onboarded) state.onboarded = true;
    if (state.onboarded) wx.switchTab({ url: '/pages/home/home' });
  }
});
