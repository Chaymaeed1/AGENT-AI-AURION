const prisma = require('./prisma.client');

/**
 * Memory Service
 * Responsible for loading and saving the user's profile context.
 * This is the "long-term memory" of the AI in Phase 1.
 */

/**
 * Get user profile from DB.
 * If no profile exists yet, returns an empty default profile.
 */
const getUserProfile = async (userId) => {
  const profile = await prisma.userProfile.findUnique({
    where: { userId },
  });

  if (!profile) {
    return {
      name: null,
      goals: [],
      skills: [],
      preferences: {},
    };
  }

  // Parse JSON strings back to objects for SQLite
  try {
    return {
      ...profile,
      goals: JSON.parse(profile.goals || '[]'),
      skills: JSON.parse(profile.skills || '[]'),
      preferences: JSON.parse(profile.preferences || '{}'),
    };
  } catch (e) {
    return profile;
  }
};

/**
 * Create or update user profile.
 * Uses upsert so we don't need to check if it exists first.
 */
const upsertUserProfile = async (userId, data) => {
  const { name, goals, skills, preferences } = data;

  const updateData = {
    ...(name !== undefined && { name }),
    ...(goals !== undefined && { goals: JSON.stringify(goals) }),
    ...(skills !== undefined && { skills: JSON.stringify(skills) }),
    ...(preferences !== undefined && { preferences: JSON.stringify(preferences) }),
  };

  return await prisma.userProfile.upsert({
    where: { userId },
    update: updateData,
    create: {
      userId,
      name: name || null,
      goals: JSON.stringify(goals || []),
      skills: JSON.stringify(skills || []),
      preferences: JSON.stringify(preferences || {}),
    },
  });
};

/**
 * Get recent messages from a conversation (for AI context window).
 * We limit to last 20 messages to avoid token overflow.
 */
const getConversationHistory = async (conversationId, limit = 20) => {
  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });

  // Format to OpenAI message format
  return messages.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
};

module.exports = {
  getUserProfile,
  upsertUserProfile,
  getConversationHistory,
};
