const express = require("express");
const router = express.Router();

const inventoryController = require("../controllers/inventoryController");
const jwtMiddleware = require("../middlewares/jwtMiddleware");

/* =======================
   READ INVENTORY
======================= */
router.get(
  "/",
  jwtMiddleware.verifyToken,
  inventoryController.readInventoryItems
);

/* =======================
   USE ITEM ON PET
======================= */
router.post(
  "/use",
  jwtMiddleware.verifyToken,
  inventoryController.validateUseItemInput,
  inventoryController.checkInventoryItemExists,
  inventoryController.checkPetExists,
  inventoryController.applyItemEffect,
  inventoryController.removeInventoryItem,
  inventoryController.sendUseItemResponse
);

module.exports = router;
