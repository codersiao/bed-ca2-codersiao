const express = require("express");
const router = express.Router();

const { verifyToken } = require("../middlewares/jwtMiddleware");
const challengesController = require("../controllers/challengesController");

// Read all challenges
router.get("/", challengesController.readAllChallenges);

// Read completed challenge by ID
router.get("/:challenge_id", challengesController.readCompletedById);

// Create challenge
router.post("/", verifyToken, challengesController.createNewChallenge);

// Update challenge
router.put(
  "/:challenge_id",
  verifyToken,
  challengesController.checkOwnership,
  challengesController.updatechallengeById
);

// Delete challenge
router.delete(
  "/:challenge_id",
  verifyToken,
  challengesController.checkOwnership,
  challengesController.deleteChallengeById
);

// Admin delete challenge
router.delete(
  "/admin/:challenge_id",
  verifyToken,
  challengesController.requireAdmin,
  challengesController.adminDeleteChallenge
);

module.exports = router;