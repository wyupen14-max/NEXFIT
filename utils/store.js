const KEY = 'fit_mvp_state';

// These collection names match the collections created in CloudBase.
// Each collection keeps one private, owner-only document for its data bucket.
const BUCKETS = {
  profile: ['profiles', 'main'],
  weights: ['body_metrics', 'weights'],
  meals: ['diet_logs', 'meals'],
  workouts: ['workout_logs', 'workouts'],
  plan: ['weekly_plans', 'plan']
};

let cloudEnabled = false;
let cloudReady = false;
let readyPromise = Promise.resolve();
let syncQueue = Promise.resolve();
let syncErrorShown = false;

function emptyState() {
  return { profile: null, onboarded: false, meals: [], workouts: [], weights: [], plan: null, customFoods: [] };
}

function getState() {
  return { ...emptyState(), ...(wx.getStorageSync(KEY) || {}) };
}

function writeLocal(state) {
  wx.setStorageSync(KEY, state);
  return state;
}

function mergeRows(localRows, cloudRows, key) {
  const rows = new Map();
  (localRows || []).forEach(row => rows.set(String(row[key]), row));
  (cloudRows || []).forEach(row => rows.set(String(row[key]), row));
  return Array.from(rows.values());
}

function mergeState(local, cloud) {
  return {
    ...emptyState(),
    ...local,
    ...cloud,
    profile: cloud.profile || local.profile || null,
    onboarded: !!(cloud.onboarded || local.onboarded),
    meals: mergeRows(local.meals, cloud.meals, 'id'),
    workouts: mergeRows(local.workouts, cloud.workouts, 'id'),
    weights: mergeRows(local.weights, cloud.weights, 'date'),
    customFoods: mergeRows(local.customFoods, cloud.customFoods, 'name'),
    plan: cloud.plan || local.plan || null
  };
}

function db() {
  return wx.cloud.database();
}

async function readBucket(collectionName, bucket) {
  const result = await db().collection(collectionName).where({ bucket }).limit(1).get();
  return result.data && result.data[0] ? result.data[0] : null;
}

async function writeBucket(collectionName, bucket, payload) {
  const collection = db().collection(collectionName);
  const current = await readBucket(collectionName, bucket);
  const data = { bucket, payload, updatedAt: Date.now() };
  if (current && current._id) {
    await collection.doc(current._id).update({ data });
  } else {
    await collection.add({ data });
  }
}

async function syncSnapshot(state) {
  const profilePayload = { profile: state.profile || null, onboarded: !!state.onboarded, customFoods: state.customFoods || [] };
  const payloads = {
    profile: profilePayload,
    weights: state.weights || [],
    meals: state.meals || [],
    workouts: state.workouts || [],
    plan: state.plan || null
  };
  await Promise.all(Object.keys(BUCKETS).map(key => {
    const [collectionName, bucket] = BUCKETS[key];
    return writeBucket(collectionName, bucket, payloads[key]);
  }));
}

async function hydrateFromCloud() {
  try {
    const docs = {};
    await Promise.all(Object.keys(BUCKETS).map(async key => {
      const [collectionName, bucket] = BUCKETS[key];
      docs[key] = await readBucket(collectionName, bucket);
    }));

    const cloud = emptyState();
    if (docs.profile && docs.profile.payload) Object.assign(cloud, docs.profile.payload);
    if (docs.weights && Array.isArray(docs.weights.payload)) cloud.weights = docs.weights.payload;
    if (docs.meals && Array.isArray(docs.meals.payload)) cloud.meals = docs.meals.payload;
    if (docs.workouts && Array.isArray(docs.workouts.payload)) cloud.workouts = docs.workouts.payload;
    if (docs.plan && docs.plan.payload) cloud.plan = docs.plan.payload;

    const local = getState();
    const state = mergeState(local, cloud);
    writeLocal(state);
    cloudReady = true;

    // Merge-by-id keeps local records on first connection and preserves offline additions.
    await syncSnapshot(state);
  } catch (error) {
    cloudReady = false;
    console.warn('[CloudBase] 初始化/同步失败，暂时使用本机数据：', error);
  }
}

function initCloud(envId) {
  if (!wx.cloud || cloudEnabled) return;
  try {
    wx.cloud.init({ env: envId, traceUser: true });
    cloudEnabled = true;
    readyPromise = hydrateFromCloud();
    wx.onNetworkStatusChange(({ isConnected }) => {
      if (!isConnected) return;
      if (!cloudReady) readyPromise = hydrateFromCloud();
      else saveState(getState());
    });
  } catch (error) {
    cloudReady = false;
    console.warn('[CloudBase] 初始化失败：', error);
  }
}

async function getReadyState() {
  await readyPromise;
  return getState();
}

function saveState(state) {
  writeLocal(state);
  if (cloudEnabled) {
    syncQueue = syncQueue
      .then(() => readyPromise)
      .then(() => {
        if (!cloudReady) throw new Error('云端尚未就绪');
        return syncSnapshot(getState());
      })
      .catch(error => {
        console.warn('[CloudBase] 云端保存失败：', error);
        if (!syncErrorShown) {
          syncErrorShown = true;
          wx.showToast({ title: '云同步失败，数据暂存在本机', icon: 'none' });
        }
      });
  }
  return state;
}

function updateState(mutator) {
  const state = getState();
  mutator(state);
  return saveState(state);
}

function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

module.exports = { getState, getReadyState, saveState, updateState, todayKey, initCloud };
