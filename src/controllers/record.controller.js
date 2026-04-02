const recordService = require('../services/record.service');

async function createRecord(req, res, next) {
  try {
    const record = recordService.createRecord(req.body, req.user.id);
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

async function listRecords(req, res, next) {
  try {
    const { type, category, startDate, endDate, page, limit } = req.query;
    const result = recordService.listRecords({ type, category, startDate, endDate, page, limit });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

async function getRecord(req, res, next) {
  try {
    const record = recordService.getRecordById(req.params.id);
    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

async function updateRecord(req, res, next) {
  try {
    const record = recordService.updateRecord(req.params.id, req.body);
    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

async function deleteRecord(req, res, next) {
  try {
    const result = recordService.deleteRecord(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

module.exports = { createRecord, listRecords, getRecord, updateRecord, deleteRecord };
