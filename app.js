function loadLocalConfig() {
  try {
    return require('./config.local');
  } catch (error) {
    return {};
  }
}

App({
  onLaunch() {
    const { initCloud } = require('./utils/store');
    const { cloudEnvId } = loadLocalConfig();
    if (cloudEnvId) initCloud(cloudEnvId);
    const state = wx.getStorageSync('fit_mvp_state') || {};
    if (state.profile && !state.onboarded) state.onboarded = true;
    if (state.onboarded) wx.switchTab({ url: '/pages/home/home' });
  }
});
