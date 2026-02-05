const express = require('express');
const router = express.Router();

const petsController = require('../controllers/petsController');
const jwtMiddleware = require('../middlewares/jwtMiddleware');
const inventoryController = require('../controllers/inventoryController');
/* =======================
   PET SHOP
======================= */

router.get(
  '/species',
  petsController.readAllSpecies,
  petsController.sendPetsResponse
);

router.post(
  "/adopt",
  jwtMiddleware.verifyToken,
  petsController.validateAdoptPetInput,
  petsController.checkSpeciesExists,
  petsController.checkUserHasEnoughPoints,
  petsController.deductPointsForAdoption,
  petsController.adoptPet,
  petsController.sendPetsResponse
);

/* =======================
   MY PETS
======================= */

router.get(
  '/my',
  jwtMiddleware.verifyToken,
  petsController.readUserPets,
  petsController.sendPetsResponse
);

router.put(
  '/:petId/rename',
  jwtMiddleware.verifyToken,
  petsController.checkPetOwnership,
  petsController.renamePet,
  petsController.sendPetsResponse
);

router.post(
  '/upgrade/:pet_id',
  jwtMiddleware.verifyToken,
  petsController.checkPetOwnership,
  petsController.checkUpgradePoints,
  petsController.deductUpgradePoints,
  petsController.applyPetUpgrade,
  petsController.sendPetsResponse
);

router.post(
  '/:petId/add-exp',
  jwtMiddleware.verifyToken,
  petsController.validateAddExpInput,
  petsController.checkPetExistsForExp,
  petsController.addExpToPet,
  inventoryController.removeInventoryItem,
  petsController.getUpdatedPetInfo
);

router.delete(
  '/:petId/release',
  jwtMiddleware.verifyToken,
  petsController.checkPetOwnership,
  petsController.releasePet,
  petsController.sendPetsResponse
);
module.exports = router;