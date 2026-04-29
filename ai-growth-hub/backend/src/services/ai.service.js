const OpenAI = require('openai');
const { buildSystemPrompt } = require('./prompt.service');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * AI Service
 * Single entry point for all OpenAI API calls.
 * In Phase 2, this will be extended with a router that picks the right module.
 */

/**
 * Send a message to the AI and get a response.
 *
 * @param {Object} userProfile - User's profile (name, goals, skills, preferences)
 * @param {Array}  history     - Previous messages [{ role, content }]
 * @param {string} newMessage  - The user's latest message
 * @returns {string} AI response text
 */
const chat = async (userProfile, history, newMessage) => {
  const systemPrompt = buildSystemPrompt(userProfile);

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: newMessage },
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages,
      temperature: 0.7,       // Balanced creativity vs consistency
      max_tokens: 1000,       // Cap cost per response
    });

    return completion.choices[0].message.content;
  } catch (err) {
    // Surface OpenAI errors with a clear message
    if (err.status === 401) {
      throw new Error('Invalid OpenAI API key. Please check your .env file.');
    }
    if (err.status === 429) {
      throw new Error('OpenAI rate limit reached. Please try again in a moment.');
    }
    throw new Error(`AI service error: ${err.message}`);
  }
};

/**
 * Generate a short title for a new conversation based on the first message.
 * Used to auto-name conversations in the sidebar.
 */
const generateTitle = async (firstMessage) => {
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Generate a short (3-5 words) title for a conversation that starts with this message. Return ONLY the title, no quotes, no punctuation at end.',
        },
        { role: 'user', content: firstMessage },
      ],
      temperature: 0.5,
      max_tokens: 20,
    });
    return completion.choices[0].message.content.trim();
  } catch {
    return 'New Conversation';
  }
};

module.exports = { chat, generateTitle };
