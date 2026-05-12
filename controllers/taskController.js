const Task = require('../models/Task');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Log = require('../models/Log');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res) => {
  try {
    const { title, description, assignedTo, priority, deadline, tags, estimatedHours } = req.body;

    // Verify assigned user exists
    const assignedUser = await User.findById(assignedTo);
    if (!assignedUser) {
      return res.status(404).json({ message: 'Assigned user not found' });
    }

    const task = await Task.create({
      title,
      description,
      assignedTo,
      assignedBy: req.user._id,
      priority: priority || 'medium',
      deadline: deadline ? new Date(deadline) : null,
      tags: tags || [],
      estimatedHours: estimatedHours || 0
    });

    // Update employee task counts
    const employee = await Employee.findOne({ userId: assignedTo });
    if (employee) {
      employee.tasksPending += 1;
      await employee.save();
    }

    // Log the action
    await Log.create({
      userId: req.user._id,
      action: 'create_task',
      entityType: 'task',
      entityId: task._id,
      details: { title, assignedTo }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`user-${assignedTo}`).emit('task-created', task);

    res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res) => {
  try {
    const { status, assignedTo, priority } = req.query;
    
    const filter = {};
    
    // If user is employee, only show their tasks
    if (req.user.role === 'employee') {
      filter.assignedTo = req.user._id;
    } else if (assignedTo) {
      filter.assignedTo = assignedTo;
    }
    
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user has access
    if (req.user.role === 'employee' && task.assignedTo._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this task' });
    }

    res.json(task);
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // Check if user has access
    if (req.user.role === 'employee' && task.assignedTo.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this task' });
    }

    const { title, description, status, priority, deadline, actualHours } = req.body;
    
    // Track status change for employee metrics
    const oldStatus = task.status;
    
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (priority) task.priority = priority;
    if (deadline) task.deadline = new Date(deadline);
    if (actualHours !== undefined) task.actualHours = actualHours;

    // If task is completed, set completion date
    if (status === 'completed' && oldStatus !== 'completed') {
      task.completedAt = new Date();
      
      // Update employee metrics
      const employee = await Employee.findOne({ userId: task.assignedTo });
      if (employee) {
        employee.tasksCompleted += 1;
        employee.tasksPending = Math.max(0, employee.tasksPending - 1);
        
        // Calculate productivity score (simple formula)
        const totalTasks = employee.tasksCompleted + employee.tasksPending;
        if (totalTasks > 0) {
          employee.productivityScore = Math.round((employee.tasksCompleted / totalTasks) * 100);
        }
        await employee.save();
      }
    }

    await task.save();

    // Log the action
    await Log.create({
      userId: req.user._id,
      action: 'update_task',
      entityType: 'task',
      entityId: task._id,
      details: { status: task.status }
    });

    // Emit socket event
    const io = req.app.get('io');
    io.to(`user-${task.assignedTo}`).emit('task-updated', task);

    res.json(task);
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private (Admin only)
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    await task.deleteOne();

    // Log the action
    await Log.create({
      userId: req.user._id,
      action: 'delete_task',
      entityType: 'task',
      entityId: task._id,
      details: { title: task.title }
    });

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get task statistics
// @route   GET /api/tasks/stats
// @access  Private
const getTaskStats = async (req, res) => {
  try {
    const stats = await Task.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const priorityStats = await Task.aggregate([
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      byStatus: stats,
      byPriority: priorityStats
    });
  } catch (error) {
    console.error('Get task stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getTaskStats
};
