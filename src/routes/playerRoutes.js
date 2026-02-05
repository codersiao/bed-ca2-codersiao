const express = require('express');
const router = express.Router();

const playerController = require('../controllers/playerController');
const jwtMiddleware = require('../middlewares/jwtMiddleware');
const userController = require('../controllers/usersController');

/* =======================
   PLAYER POINTS
======================= */
router.get(
  '/points',
  jwtMiddleware.verifyToken,
  playerController.getPlayerPoints,
  playerController.sendPlayerResponse
);

router.post(
  '/points',
  jwtMiddleware.verifyToken,
  playerController.addPlayerPoints,
  playerController.sendPlayerResponse
);

/* =======================
   LOGGED-IN USER (SELF)
======================= */
router.get(
  '/me',
  jwtMiddleware.verifyToken,
  userController.readMyProfile
);

router.put(
  '/me',
  jwtMiddleware.verifyToken,
  userController.updateMyProfile
);

router.delete(
  '/me',
  jwtMiddleware.verifyToken,
  userController.deleteMyAccount
);

module.exports = router;
