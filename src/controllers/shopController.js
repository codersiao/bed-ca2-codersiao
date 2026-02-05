const shopModel = require("../models/shopModels");
const userModel = require("../models/usersModels");

//////////////////////////////////////////////////////
// VALIDATE BUY INPUT
//////////////////////////////////////////////////////
module.exports.validateBuyInput = (req, res, next) => {
  const { item_id } = req.body;

  if (!item_id) {
    return res.status(400).json({
      message: "item_id is missing"
    });
  }

  res.locals.buyData = {
    user_id: res.locals.userId,
    item_id
  };

  next();
};

//////////////////////////////////////////////////////
// CHECK ITEM EXISTS
//////////////////////////////////////////////////////
module.exports.checkItemExists = (req, res, next) => {
  const data = { item_id: res.locals.buyData.item_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkItemExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.locals.item = results[0];
    next();
  };

  shopModel.selectItemById(data, callback);
};

//////////////////////////////////////////////////////
// CHECK PLAYER HAS ENOUGH POINTS
//////////////////////////////////////////////////////
module.exports.checkPlayerHasEnoughPoints = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkPlayerHasEnoughPoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    const playerPoints = results[0].points;
    const itemPrice = res.locals.item.price;

    if (playerPoints < itemPrice) {
      return res.status(403).json({
        message: "Not enough points"
      });
    }

    res.locals.playerPoints = playerPoints;
    next();
  };

  userModel.getPlayerByUserId(data, callback);
};

//////////////////////////////////////////////////////
// INSERT ITEM INTO INVENTORY
//////////////////////////////////////////////////////
module.exports.insertInventoryItem = (req, res, next) => {
  const data = {
    user_id: res.locals.userId,
    item_id: res.locals.buyData.item_id
  };

  const callback = (error) => {
    if (error) {
      console.error("Error insertInventoryItem:", error);
      return res.status(500).json({ message: "Database error" });
    }

    next();
  };

  shopModel.insertInventoryItem(data, callback);
};

//////////////////////////////////////////////////////
// DEDUCT PLAYER POINTS
//////////////////////////////////////////////////////
module.exports.deductPlayerPoints = (req, res, next) => {
  
    if (res.locals.role === "admin") {
    return next();
  }
  const data = {
    user_id: res.locals.userId,
    points: res.locals.item.price
  };

  const callback = (error) => {
    if (error) {
      console.error("Error deductPlayerPoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    next();
  };

  shopModel.deductPlayerPoints(data, callback);
};

//////////////////////////////////////////////////////
// READ SHOP ITEMS
//////////////////////////////////////////////////////
module.exports.readShopItems = (req, res) => {
 const callback = (error, results) => {
    if (error) {
      console.error("Error readAllChallenges:", error);
      return res.status(500).json({ message: "Database error" });
    }
    res.status(200).json(results);
  };
  shopModel.selectAllItems(callback);
};

//////////////////////////////////////////////////////
// FINAL RESPONSE
//////////////////////////////////////////////////////
module.exports.sendBuyResponse = (req, res) => {
  res.status(201).json({
    message: "Item purchased successfully",
    item: res.locals.item
  });
};
