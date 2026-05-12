const OpenAI = require('openai');
const TASK_EXTRACTION_PROMPT = require('../prompts/taskExtraction');
const MEETING_EXTRACTION_PROMPT = require('../prompts/meetingExtraction');
const GENERAL_ASSISTANT_PROMPT = require('../prompts/generalAssistant');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Parse natural language command to extract intent and structured data
 */
async function parseCommand(userInput, context = {}) {
  try {
    // Determine the type of command based on keywords
    const lowerInput = userInput.toLowerCase();
    
    if (lowerInput.includes('task') || lowerInput.includes('assign') || lowerInput.includes('create')) {
      return await parseTaskCommand(userInput, context);
    } else if (lowerInput.includes('meeting') || lowerInput.includes('schedule') || lowerInput.includes('book')) {
      return await parseMeetingCommand(userInput, context);
    } else {
      return await parseGeneralQuery(userInput, context);
    }
  } catch (error) {
    console.error('Command parsing error:', error);
    return {
      action: 'error',
      message: 'Failed to parse command',
      error: error.message
    };
  }
}

/**
 * Parse task-related commands
 */
async function parseTaskCommand(userInput, context) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: TASK_EXTRACTION_PROMPT },
        { role: 'user', content: userInput }
      ],
      temperature: 0.3,
      max_tokens: 500
    });

    const result = JSON.parse(completion.choices[0].message.content);
    return result;
  } catch (error) {
    console.error('Task parsing error:', error);
    return {
      action: 'error',
      message: 'Failed to parse task command'
    };
  }
}

/**
 * Parse meeting-related commands
 */
async function parseMeetingCommand(userInput, context) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: MEETING_EXTRACTION_PROMPT },
        { role: 'user', content: userInput }
      ],
      temperature: 0.3,
      max_tokens: 500
    });

    const result = JSON.parse(completion.choices[0].message.content);
    return result;
  } catch (error) {
    console.error('Meeting parsing error:', error);
    return {
      action: 'error',
      message: 'Failed to parse meeting command'
    };
  }
}

/**
 * Parse general queries
 */
async function parseGeneralQuery(userInput, context) {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: GENERAL_ASSISTANT_PROMPT },
        { role: 'user', content: userInput }
      ],
      temperature: 0.7,
      max_tokens: 300
    });

    return {
      action: 'chat',
      response: completion.choices[0].message.content
    };
  } catch (error) {
    console.error('General query error:', error);
    return {
      action: 'error',
      message: 'Failed to process query'
    };
  }
}

/**
 * Generate meeting summary from transcript
 */
async function generateMeetingSummary(transcript) {
  try {
    const MEETING_SUMMARY_PROMPT = require('../prompts/meetingSummary');
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: MEETING_SUMMARY_PROMPT },
        { role: 'user', content: transcript }
      ],
      temperature: 0.3,
      max_tokens: 1000
    });

    const result = JSON.parse(completion.choices[0].message.content);
    return result;
  } catch (error) {
    console.error('Meeting summary error:', error);
    return {
      summary: 'Failed to generate summary',
      key_points: [],
      decisions: [],
      action_items: [],
      next_steps: []
    };
  }
}

module.exports = {
  parseCommand,
  parseTaskCommand,
  parseMeetingCommand,
  parseGeneralQuery,
  generateMeetingSummary
};
