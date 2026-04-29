const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Router Service
 * Classifies user intent to route to the correct specialized expert.
 */
const classifyIntent = async (message) => {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Classify the user message into exactly ONE of these categories:
- CAREER: CV help, job search, interviews, resumes, career paths, LinkedIn.
- LEARNING: Study plans, explanations of topics, quizzes, summaries, learning roadmaps.
- GENERAL: General chat, greetings, goal setting, productivity, or anything else.

Return ONLY the word: CAREER, LEARNING, or GENERAL.`,
        },
        { role: 'user', content: message },
      ],
      temperature: 0, // High consistency
      max_tokens: 10,
    });

    const intent = response.choices[0].message.content.trim().toUpperCase();
    
    // Fallback validation
    if (['CAREER', 'LEARNING', 'GENERAL'].includes(intent)) {
      return intent;
    }
    return 'GENERAL';
  } catch (err) {
    console.error('Router classification failed:', err);
    return 'GENERAL';
  }
};

module.exports = { classifyIntent };
