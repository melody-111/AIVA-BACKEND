const { parseCommand, generateMeetingSummary } = require('../ai-layer/agents/commandParser');
const { parseDate, parseTime, parseDuration, combineDateTime } = require('../ai-layer/utils/dateParser');
const { speechToText, textToSpeech } = require('../services/voiceService');
const { generateVideoAndWait } = require('../services/digitalHumanService');
const Task = require('../models/Task');
const Meeting = require('../models/Meeting');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Log = require('../models/Log');
const multer = require('multer');

// Configure multer for audio file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage });

/**
 * Process AI command (text or voice)
 */
const processCommand = async (req, res) => {
  try {
    const { command, useDigitalHuman = false } = req.body;
    const userId = req.user._id;

    // Parse the command using AI
    const parsed = await parseCommand(command, { userId });

    let result;
    let responseText;

    // Execute the parsed action
    switch (parsed.action) {
      case 'create_task':
        result = await executeCreateTask(parsed, userId);
        responseText = `Task created: "${result.title}" assigned to ${parsed.assigned_to}`;
        break;

      case 'schedule_meeting':
        result = await executeScheduleMeeting(parsed, userId);
        responseText = `Meeting scheduled: "${result.title}" on ${parsed.start_time}`;
        break;

      case 'chat':
        responseText = parsed.response;
        result = { message: parsed.response };
        break;

      case 'unknown':
        responseText = "I'm not sure what you'd like me to do. Could you please clarify?";
        result = { message: responseText };
        break;

      case 'error':
        responseText = parsed.message || "I encountered an error processing your request.";
        result = { error: parsed.message };
        break;

      default:
        responseText = "I couldn't understand that command. Please try again.";
        result = { message: responseText };
    }

    // Log the AI command
    await Log.create({
      userId,
      action: 'ai_command',
      entityType: 'ai_command',
      details: {
        command,
        parsedAction: parsed.action,
        result: responseText
      }
    });

    // Generate digital human video if requested
    let videoUrl = null;
    if (useDigitalHuman && responseText) {
      try {
        videoUrl = await generateVideoAndWait(responseText);
      } catch (videoError) {
        console.error('Digital human generation failed:', videoError);
        // Continue without video if generation fails
      }
    }

    res.json({
      success: true,
      parsed,
      result,
      response: responseText,
      videoUrl
    });
  } catch (error) {
    console.error('Process command error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process command',
      error: error.message
    });
  }
};

/**
 * Execute task creation from parsed command
 */
async function executeCreateTask(parsed, userId) {
  // Find user by name
  const assignedUser = await User.findOne({ 
    name: { $regex: parsed.assigned_to, $options: 'i' } 
  });

  if (!assignedUser) {
    throw new Error(`User "${parsed.assigned_to}" not found`);
  }

  // Parse deadline
  let deadline = null;
  if (parsed.deadline) {
    const parsedDate = parseDate(parsed.deadline);
    deadline = parsedDate;
  }

  // Create task
  const task = await Task.create({
    title: parsed.title,
    description: parsed.description || '',
    assignedTo: assignedUser._id,
    assignedBy: userId,
    priority: parsed.priority || 'medium',
    deadline
  });

  // Update employee metrics
  const employee = await Employee.findOne({ userId: assignedUser._id });
  if (employee) {
    employee.tasksPending += 1;
    await employee.save();
  }

  // Emit socket event
  const io = req.app.get('io');
  io.to(`user-${assignedUser._id}`).emit('task-created', task);

  return task;
}

/**
 * Execute meeting scheduling from parsed command
 */
async function executeScheduleMeeting(parsed, userId) {
  // Find participants by names
  const participantIds = [];
  const participantNames = Array.isArray(parsed.participants) ? parsed.participants : [parsed.participants];

  for (const name of participantNames) {
    const user = await User.findOne({ 
      name: { $regex: name, $options: 'i' } 
    });
    if (user) {
      participantIds.push(user._id);
    }
  }

  // Add organizer as participant
  if (!participantIds.includes(userId)) {
    participantIds.push(userId);
  }

  // Parse start time
  const parsedDate = parseDate(parsed.start_time);
  const parsedTime = parseTime(parsed.start_time);
  const startTime = combineDateTime(parsedDate, parsedTime);

  // Parse duration
  const durationMinutes = parseDuration(parsed.duration || '1 hour');
  const endTime = new Date(startTime.getTime() + durationMinutes * 60000);

  // Create meeting
  const meeting = await Meeting.create({
    title: parsed.title,
    description: parsed.description || '',
    organizer: userId,
    participants: participantIds,
    startTime,
    endTime,
    location: parsed.location || 'Virtual'
  });

  // Emit socket event to all participants
  const io = req.app.get('io');
  participantIds.forEach(participantId => {
    io.to(`user-${participantId}`).emit('meeting-created', meeting);
  });

  return meeting;
}

/**
 * Process voice input (speech to text)
 */
const processVoiceInput = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No audio file provided' });
    }

    // Convert speech to text
    const text = await speechToText(req.file.buffer);

    res.json({
      success: true,
      text
    });
  } catch (error) {
    console.error('Process voice input error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process voice input',
      error: error.message
    });
  }
};

/**
 * Generate speech from text (text to speech)
 */
const generateSpeech = async (req, res) => {
  try {
    const { text, voiceId } = req.body;

    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    // Generate speech
    const audioBuffer = await textToSpeech(text, voiceId);

    res.set('Content-Type', 'audio/mpeg');
    res.send(audioBuffer);
  } catch (error) {
    console.error('Generate speech error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate speech',
      error: error.message
    });
  }
};

/**
 * Generate meeting summary
 */
const generateSummary = async (req, res) => {
  try {
    const { transcript } = req.body;

    if (!transcript) {
      return res.status(400).json({ message: 'Transcript is required' });
    }

    // Generate summary using AI
    const summary = await generateMeetingSummary(transcript);

    res.json({
      success: true,
      summary
    });
  } catch (error) {
    console.error('Generate summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate summary',
      error: error.message
    });
  }
};

module.exports = {
  processCommand,
  processVoiceInput: upload.single('audio'),
  processVoiceInputHandler: processVoiceInput,
  generateSpeech,
  generateSummary
};
