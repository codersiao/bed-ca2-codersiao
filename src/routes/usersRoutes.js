const express = require('express');
const router = express.Router();

const userController = require('../controllers/usersController');
const petsController = require('../controllers/petsController');

const bcryptMiddleware = require('../middlewares/bcryptMiddleware');
const jwtMiddleware = require('../middlewares/jwtMiddleware');

/* =======================
   AUTH
======================= */
router.post(
  '/login',
  userController.login,
  bcryptMiddleware.comparePassword,
  jwtMiddleware.generateToken,
  jwtMiddleware.sendToken
);

router.post(
  '/register',
  userController.checkUsernameOrEmailExist,
  bcryptMiddleware.hashPassword,
  userController.register,
  jwtMiddleware.generateToken,
    userController.createPlayerForUser,
  jwtMiddleware.sendToken
);


/* =======================
   USERS (ADMIN ONLY)
======================= */
router.get(
  '/',
  jwtMiddleware.verifyToken,
  jwtMiddleware.verifyAdmin,
  userController.readAllUser
);

router.get(
  '/:user_id',
  jwtMiddleware.verifyToken,
  jwtMiddleware.verifyAdmin,
  userController.readUserById
);

router.post(
  '/',
  jwtMiddleware.verifyToken,
  jwtMiddleware.verifyAdmin,
  userController.checkDuplicateUsername,
  userController.createNewUser
);
    
router.delete(
  '/:user_id',
  jwtMiddleware.verifyToken,
  jwtMiddleware.verifyAdmin,
  userController.deleteUserById
);

router.put(
  '/:user_id',
  jwtMiddleware.verifyToken,
  userController.checkDuplicateUsername,
  userController.updateUserById
);

/* =======================
   USER PETS (AUTH USER)
======================= */
router.get(
  '/:user_id/pets',
  jwtMiddleware.verifyToken,
  petsController.readUserPets
);

router.post(
  '/:user_id/pets',
  jwtMiddleware.verifyToken,
  petsController.adoptPet
);

module.exports = router;
