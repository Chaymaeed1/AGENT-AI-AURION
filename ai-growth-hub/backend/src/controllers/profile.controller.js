const { getUserProfile, upsertUserProfile } = require('../services/memory.service');

// ─────────────────────────────────────────────
// GET /api/profile  (protected)
// Returns the logged-in user's profile
// ─────────────────────────────────────────────
const getProfile = async (req, res, next) => {
  try {
    const profile = await getUserProfile(req.user.id);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────
// PUT /api/profile  (protected)
// Update name, goals, skills, preferences
// ─────────────────────────────────────────────
const updateProfile = async (req, res, next) => {
  try {
    const { name, goals, skills, preferences } = req.body;

    // Validate types if provided
    if (goals !== undefined && !Array.isArray(goals)) {
      return res.status(400).json({ error: 'Goals must be an array of strings.' });
    }
    if (skills !== undefined && !Array.isArray(skills)) {
      return res.status(400).json({ error: 'Skills must be an array of strings.' });
    }

    const profile = await upsertUserProfile(req.user.id, {
      name,
      goals,
      skills,
      preferences,
    });

    res.json({
      message: 'Profile updated successfully!',
      profile,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProfile, updateProfile };
