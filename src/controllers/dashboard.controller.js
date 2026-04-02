const dashboardService = require('../services/dashboard.service');

async function getSummary(req, res, next) {
  try {
    const data = dashboardService.getSummary();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getCategoryTotals(req, res, next) {
  try {
    const data = dashboardService.getCategoryTotals();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getMonthlyTrends(req, res, next) {
  try {
    const months = parseInt(req.query.months) || 12;
    const data = dashboardService.getMonthlyTrends(months);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getWeeklyTrends(req, res, next) {
  try {
    const weeks = parseInt(req.query.weeks) || 8;
    const data = dashboardService.getWeeklyTrends(weeks);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function getRecentActivity(req, res, next) {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const data = dashboardService.getRecentActivity(limit);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getSummary, getCategoryTotals, getMonthlyTrends, getWeeklyTrends, getRecentActivity };
