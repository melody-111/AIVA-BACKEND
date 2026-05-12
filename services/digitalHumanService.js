const axios = require('axios');

/**
 * Generate digital human video using D-ID API
 */
async function generateDigitalHumanVideo(text, imageUrl = null) {
  try {
    const apiKey = process.env.DID_API_KEY;
    if (!apiKey) {
      throw new Error('D-ID API key not configured');
    }

    // Default avatar image if none provided
    const defaultImage = 'https://d-id-public-bucket.s3.amazonaws.com/alice.jpg';
    const imageToUse = imageUrl || defaultImage;

    // Create a new talk
    const response = await axios.post(
      'https://api.d-id.com/talks',
      {
        source_url: imageToUse,
        script: {
          type: 'text',
          input: text
        },
        config: {
          fluent: true,
          pad_audio: 0.0
        }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        }
      }
    );

    const talkId = response.data.id;
    return talkId;
  } catch (error) {
    console.error('Digital human video generation error:', error);
    throw new Error('Failed to generate digital human video');
  }
}

/**
 * Check the status of a digital human video generation
 */
async function getVideoStatus(talkId) {
  try {
    const response = await axios.get(
      `https://api.d-id.com/talks/${talkId}`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.DID_API_KEY}`
        }
      }
    );

    return {
      status: response.data.status,
      result_url: response.data.result_url,
      error: response.data.error
    };
  } catch (error) {
    console.error('Get video status error:', error);
    throw new Error('Failed to check video status');
  }
}

/**
 * Wait for video generation to complete
 */
async function waitForVideoCompletion(talkId, maxAttempts = 30, interval = 2000) {
  let attempts = 0;

  while (attempts < maxAttempts) {
    const status = await getVideoStatus(talkId);

    if (status.status === 'completed') {
      return status.result_url;
    }

    if (status.status === 'error') {
      throw new Error(`Video generation failed: ${status.error}`);
    }

    // Wait before next check
    await new Promise(resolve => setTimeout(resolve, interval));
    attempts++;
  }

  throw new Error('Video generation timed out');
}

/**
 * Generate video and wait for completion (convenience function)
 */
async function generateVideoAndWait(text, imageUrl = null) {
  try {
    const talkId = await generateDigitalHumanVideo(text, imageUrl);
    const videoUrl = await waitForVideoCompletion(talkId);
    return videoUrl;
  } catch (error) {
    console.error('Generate video and wait error:', error);
    throw error;
  }
}

module.exports = {
  generateDigitalHumanVideo,
  getVideoStatus,
  waitForVideoCompletion,
  generateVideoAndWait
};
