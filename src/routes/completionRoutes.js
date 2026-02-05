const express = require('express');
const router = express.Router();

const completionController = require('../controllers/completionController');
const jwtMiddleware = require('../middlewares/jwtMiddleware');
const badgesController = require("../controllers/badgesController");

// Complete a challenge
router.post(
  "/",
  jwtMiddleware.verifyToken,
  completionController.validateCompletionInput,
  completionController.checkChallengeExists,
  completionController.checkNotCompletedBefore,
  completionController.insertCompletion,
  completionController.addCompletionPoints,
  badgesController.getCompletionCount,
  badgesController.findEligibleBadges,
  badgesController.insertUserBadges,
  badgesController.grantBonusReward,
  completionController.sendCompletionResponse
);

router.post(
  "/:completion_id/review",
  jwtMiddleware.verifyToken,
  completionController.checkCompletionBelongsToUser, 
  completionController.validateReviewInput,
  completionController.createCompletionReview
);

// Edit a review
router.put(
  "/review/:review_id",
  jwtMiddleware.verifyToken,
  completionController.checkReviewOwner,
  completionController.updateReview
);

// Delete a review
router.delete(
  "/review/:review_id",
  jwtMiddleware.verifyToken,
  completionController.checkReviewOwner,
  completionController.deleteReview
);

router.get(
  '/my',
  jwtMiddleware.verifyToken,
  completionController.readMyCompletionsWithReviews  
);

module.exports = router;