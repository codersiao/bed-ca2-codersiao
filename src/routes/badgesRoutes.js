const express = require('express');
const router = express.Router();

const badgesController = require("../controllers/badgesController");
const jwtMiddleware = require('../middlewares/jwtMiddleware');

// Public routes
router.get('/', badgesController.readAllBadges);
router.get('/:id', badgesController.getBadgeById);

// User badge progress
router.get('/user/my-badges', jwtMiddleware.verifyToken, badgesController.readUserBadges);

// Badge progress (if you have this endpoint)
router.get('/progress', jwtMiddleware.verifyToken, badgesController.getBadgeProgress);

module.exports = router;