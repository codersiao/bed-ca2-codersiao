const express = require("express");
const router = express.Router();

const shopController = require("../controllers/shopController");
const jwtMiddleware = require("../middlewares/jwtMiddleware");

/* =======================
   READ SHOP ITEMS
======================= */
router.get(
  "/",
  jwtMiddleware.verifyToken,
  shopController.readShopItems
);

/* =======================
   BUY ITEM
======================= */
router.post(
  "/buy",
  jwtMiddleware.verifyToken,
  shopController.validateBuyInput,
  shopController.checkItemExists,
  shopController.checkPlayerHasEnoughPoints,
  shopController.insertInventoryItem,
  shopController.deductPlayerPoints,
  shopController.sendBuyResponse
);

module.exports = router;
