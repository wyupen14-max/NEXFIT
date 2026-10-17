function bmr(profile) {
  const { weight, height, age, sex, bodyFat } = profile;
  if (Number(bodyFat) > 0 && Number(bodyFat) < 60) {
    return Math.round(370 + 21.6 * Number(weight) * (1 - Number(bodyFat) / 100));
  }
  return Math.round(10 * Number(weight) + 6.25 * Number(height) - 5 * Number(age) + (sex === '男' ? 5 : -161));
}

function dailyTarget(profile) {
  const maintenance = bmr(profile) * 1.4;
  return Math.round(maintenance + (profile.goal === '减脂' ? -400 : profile.goal === '增肌' ? 250 : 0));
}

function workoutKcal(weight, totalSets) {
  // ponytail: Estimate strength-training time as 2.5 min per set at 4.5 MET; replace with duration input when users need better accuracy.
  return Math.round(4.5 * 3.5 * Number(weight) / 200 * (Number(totalSets) * 2.5));
}

module.exports = { bmr, dailyTarget, workoutKcal };
