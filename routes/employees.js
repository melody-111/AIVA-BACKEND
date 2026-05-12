const express = require('express');
const router = express.Router();
const {
  getEmployees,
  getEmployeeById,
  updateEmployee,
  getProductivityMetrics
} = require('../controllers/employeeController');
const { protect, adminOnly } = require('../middlewares/auth');

router.route('/')
  .get(protect, getEmployees);

router.route('/metrics')
  .get(protect, getProductivityMetrics);

router.route('/:id')
  .get(protect, getEmployeeById)
  .put(protect, adminOnly, updateEmployee);

module.exports = router;
