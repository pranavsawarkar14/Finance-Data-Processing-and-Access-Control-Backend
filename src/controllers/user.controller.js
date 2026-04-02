const userService = require('../services/user.service');

async function listUsers(req, res, next) {
  try {
    const { role, status, page, limit } = req.query;
    const result = userService.listUsers({ role, status, page, limit });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function getUser(req, res, next) {
  try {
    const user = userService.getUserById(req.params.id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const user = userService.updateUser(req.params.id, req.body);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

async function deactivateUser(req, res, next) {
  try {
    const user = userService.deactivateUser(req.params.id, req.user.id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, getUser, updateUser, deactivateUser };
