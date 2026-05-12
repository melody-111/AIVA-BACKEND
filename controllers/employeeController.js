const Employee = require('../models/Employee');
const User = require('../models/User');

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private
const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate('userId', 'name email avatar')
      .populate('managerId', 'name email')
      .sort({ createdAt: -1 });

    res.json(employees);
  } catch (error) {
    console.error('Get employees error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single employee
// @route   GET /api/employees/:id
// @access  Private
const getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('userId', 'name email avatar')
      .populate('managerId', 'name email');

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.json(employee);
  } catch (error) {
    console.error('Get employee error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private (Admin only)
const updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const { department, position, skills, managerId, availability } = req.body;
    
    if (department) employee.department = department;
    if (position) employee.position = position;
    if (skills) employee.skills = skills;
    if (managerId) employee.managerId = managerId;
    if (availability) employee.availability = availability;

    await employee.save();

    res.json(employee);
  } catch (error) {
    console.error('Update employee error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get productivity metrics
// @route   GET /api/employees/metrics
// @access  Private
const getProductivityMetrics = async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate('userId', 'name email')
      .sort({ productivityScore: -1 });

    const metrics = employees.map(emp => ({
      employeeId: emp._id,
      name: emp.userId.name,
      email: emp.userId.email,
      department: emp.department,
      tasksCompleted: emp.tasksCompleted,
      tasksPending: emp.tasksPending,
      productivityScore: emp.productivityScore,
      availability: emp.availability
    }));

    // Calculate team averages
    const avgProductivity = metrics.reduce((sum, m) => sum + m.productivityScore, 0) / metrics.length;
    const totalTasksCompleted = metrics.reduce((sum, m) => sum + m.tasksCompleted, 0);
    const totalTasksPending = metrics.reduce((sum, m) => sum + m.tasksPending, 0);

    res.json({
      employees: metrics,
      teamStats: {
        averageProductivity: Math.round(avgProductivity),
        totalTasksCompleted,
        totalTasksPending,
        totalEmployees: metrics.length
      }
    });
  } catch (error) {
    console.error('Get productivity metrics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  getEmployees,
  getEmployeeById,
  updateEmployee,
  getProductivityMetrics
};
