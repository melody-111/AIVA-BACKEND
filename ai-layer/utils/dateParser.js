/**
 * Utility functions for parsing natural language dates
 */

/**
 * Parse natural language date expressions
 */
function parseDate(dateString) {
  const now = new Date();
  const lowerDate = dateString.toLowerCase();

  // Today
  if (lowerDate === 'today') {
    return now;
  }

  // Tomorrow
  if (lowerDate === 'tomorrow') {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }

  // Yesterday
  if (lowerDate === 'yesterday') {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday;
  }

  // Next week
  if (lowerDate === 'next week') {
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek;
  }

  // Day of week
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayIndex = days.findIndex(day => lowerDate.includes(day));
  
  if (dayIndex !== -1) {
    const targetDate = new Date(now);
    const currentDay = now.getDay();
    let daysUntilTarget = dayIndex - currentDay;
    
    if (daysUntilTarget <= 0) {
      daysUntilTarget += 7; // Next occurrence
    }
    
    targetDate.setDate(targetDate.getDate() + daysUntilTarget);
    return targetDate;
  }

  // Try parsing as standard date
  const parsed = new Date(dateString);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }

  // Default to tomorrow if parsing fails
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow;
}

/**
 * Parse time expressions
 */
function parseTime(timeString) {
  const now = new Date();
  const lowerTime = timeString.toLowerCase();

  // Morning (9 AM)
  if (lowerTime === 'morning') {
    const morning = new Date(now);
    morning.setHours(9, 0, 0, 0);
    return morning;
  }

  // Afternoon (2 PM)
  if (lowerTime === 'afternoon') {
    const afternoon = new Date(now);
    afternoon.setHours(14, 0, 0, 0);
    return afternoon;
  }

  // Evening (5 PM)
  if (lowerTime === 'evening') {
    const evening = new Date(now);
    evening.setHours(17, 0, 0, 0);
    return evening;
  }

  // Try parsing as standard time
  const parsed = new Date(timeString);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }

  // Default to 2 PM if parsing fails
  const defaultTime = new Date(now);
  defaultTime.setHours(14, 0, 0, 0);
  return defaultTime;
}

/**
 * Parse duration expressions
 */
function parseDuration(durationString) {
  const lowerDuration = durationString.toLowerCase();
  
  // Extract numbers
  const numberMatch = lowerDuration.match(/(\d+)/);
  const number = numberMatch ? parseInt(numberMatch[1]) : 1;

  // Hours
  if (lowerDuration.includes('hour') || lowerDuration.includes('hr')) {
    return number * 60; // Convert to minutes
  }

  // Minutes
  if (lowerDuration.includes('minute') || lowerDuration.includes('min')) {
    return number;
  }

  // Default to 1 hour
  return 60;
}

/**
 * Combine date and time
 */
function combineDateTime(date, time) {
  const combined = new Date(date);
  combined.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return combined;
}

module.exports = {
  parseDate,
  parseTime,
  parseDuration,
  combineDateTime
};
