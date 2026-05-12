const OpenAI = require('openai');
const axios = require('axios');
const FormData = require('form-data');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Convert speech to text using OpenAI Whisper API
 */
async function speechToText(audioBuffer) {
  try {
    const transcription = await openai.audio.transcriptions.create({
      file: audioBuffer,
      model: 'whisper-1',
      language: 'en'
    });

    return transcription.text;
  } catch (error) {
    console.error('Speech-to-text error:', error);
    throw new Error('Failed to transcribe audio');
  }
}

/**
 * Convert text to speech using ElevenLabs API
 */
async function textToSpeech(text, voiceId = null) {
  try {
    const voiceIdToUse = voiceId || process.env.ELEVENLABS_VOICE_ID;
    
    if (!voiceIdToUse) {
      throw new Error('ElevenLabs voice ID not configured');
    }

    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceIdToUse}`,
      {
        text: text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': process.env.ELEVENLABS_API_KEY
        },
        responseType: 'arraybuffer'
      }
    );

    return Buffer.from(response.data);
  } catch (error) {
    console.error('Text-to-speech error:', error);
    throw new Error('Failed to generate speech');
  }
}

/**
 * Get available voices from ElevenLabs
 */
async function getAvailableVoices() {
  try {
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY
      }
    });

    return response.data.voices;
  } catch (error) {
    console.error('Get voices error:', error);
    throw new Error('Failed to fetch voices');
  }
}

module.exports = {
  speechToText,
  textToSpeech,
  getAvailableVoices
};
