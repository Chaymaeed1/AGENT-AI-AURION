const OpenAI = require('openai');
const { buildSystemPrompt } = require('./prompt.service');
const { classifyIntent } = require('./router.service');
const { buildCareerPrompt } = require('./career.service');
const { buildLearningPrompt } = require('./learning.service');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * AI Service
 * Single entry point for all OpenAI API calls.
 */

/**
 * Send a message to the AI and get a response.
 */
const chat = async (userProfile, history, newMessage) => {
  // 1. Route the intent
  const intent = await classifyIntent(newMessage);
  console.log(`[AI ROUTER] Detected Intent: ${intent}`);

  // 2. Select system prompt
  let systemPrompt;
  if (intent === 'CAREER') {
    systemPrompt = buildCareerPrompt(userProfile);
  } else if (intent === 'LEARNING') {
    systemPrompt = buildLearningPrompt(userProfile);
  } else {
    systemPrompt = buildSystemPrompt(userProfile);
  }

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history,
    { role: 'user', content: newMessage },
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 1000,
    });

    return {
      reply: completion.choices[0].message.content,
      intent
    };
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
