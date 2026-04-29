const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getConversations,
  getConversationById,
  createConversation,
  deleteConversation,
} = require('../controllers/chat.controller');
const authMiddleware = require('../middleware/auth.middleware');

// All chat routes are protected
router.use(authMiddleware);

// POST /api/chat              — Send a message, get AI reply
router.post('/', sendMessage);

// GET  /api/chat/conversations         — List all conversations
router.get('/conversations', getConversations);

// POST /api/chat/conversations         — Create new conversation
router.post('/conversations', createConversation);

// GET  /api/chat/conversations/:id     — Get conversation + messages
router.get('/conversations/:id', getConversationById);

// DELETE /api/chat/conversations/:id   — Delete a conversation
router.delete('/conversations/:id', deleteConversation);

module.exports = router;
