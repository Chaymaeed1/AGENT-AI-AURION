const prisma = require('../services/prisma.client');
const { chat, generateTitle } = require('../services/ai.service');
const { getUserProfile, getConversationHistory } = require('../services/memory.service');

// ─────────────────────────────────────────────
// POST /api/chat
// Send a message, get AI response
// ─────────────────────────────────────────────
const sendMessage = async (req, res, next) => {
  try {
    const { conversationId, message } = req.body;
    const userId = req.user.id;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }
    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required.' });
    }

    // Verify this conversation belongs to the user
    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId },
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    // Load user profile (AI memory) + conversation history
    const [userProfile, history] = await Promise.all([
      getUserProfile(userId),
      getConversationHistory(conversationId),
    ]);

    // Call the AI
    const { reply, intent } = await chat(userProfile, history, message.trim());

    // Save both the user message and AI reply to DB
    const [userMsg, aiMsg] = await Promise.all([
      prisma.message.create({
        data: { conversationId, role: 'user', content: message.trim() },
      }),
      prisma.message.create({
        data: { conversationId, role: 'assistant', content: reply },
      }),
    ]);

    // If this is the first message, auto-generate a title for the conversation
    const messageCount = history.length;
    if (messageCount === 0) {
      const title = await generateTitle(message.trim());
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { title },
      });
    }

    res.json({
      reply,
      intent,
      conversationId,
      userMessageId: userMsg.id,
      aiMessageId: aiMsg.id,
    });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// GET /api/chat/conversations
// List all conversations for the logged-in user
// ─────────────────────────────────────────────
const getConversations = async (req, res, next) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        _count: { select: { messages: true } },
      },
    });

    res.json({ conversations });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// GET /api/chat/conversations/:id
// Get a single conversation with all its messages
// ─────────────────────────────────────────────
const getConversationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: req.user.id },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    res.json({ conversation });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// POST /api/chat/conversations
// Create a new empty conversation
// ─────────────────────────────────────────────
const createConversation = async (req, res, next) => {
  try {
    const conversation = await prisma.conversation.create({
      data: {
        userId: req.user.id,
        title: 'New Chat',
      },
    });

    res.status(201).json({ conversation });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// DELETE /api/chat/conversations/:id
// Delete a conversation and all its messages
// ─────────────────────────────────────────────
const deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;

    const conversation = await prisma.conversation.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    await prisma.conversation.delete({ where: { id } });

    res.json({ message: 'Conversation deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  sendMessage,
  getConversations,
  getConversationById,
  createConversation,
  deleteConversation,
};
