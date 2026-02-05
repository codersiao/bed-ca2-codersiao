const inventoryModel = require("../models/inventoryModels.js");
const petsModel = require("../models/petsModels");

//////////////////////////////////////////////////////
// READ INVENTORY ITEMS
//////////////////////////////////////////////////////
module.exports.readInventoryItems = (req, res) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error readInventoryItems:", error);
      return res.status(500).json({
        message: "Database error"
      });
    }

    res.status(200).json(results);
  };

  inventoryModel.selectInventoryByUserId(data, callback);
};

//////////////////////////////////////////////////////
// VALIDATE USE ITEM INPUT
//////////////////////////////////////////////////////
module.exports.validateUseItemInput = (req, res, next) => {
  const { inventory_id, pet_id } = req.body;

  if (!inventory_id || !pet_id) {
    return res.status(400).json({
      message: "inventory_id and pet_id are required"
    });
  }

  res.locals.useData = {
    user_id: res.locals.userId,
    inventory_id: parseInt(inventory_id),
    pet_id: parseInt(pet_id)
  };

  next();
};

//////////////////////////////////////////////////////
// CHECK INVENTORY ITEM EXISTS
//////////////////////////////////////////////////////
module.exports.checkInventoryItemExists = (req, res, next) => {
  const data = {
    inventory_id: res.locals.useData.inventory_id,
    user_id: res.locals.userId
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkInventoryItemExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Inventory item not found or doesn't belong to you"
      });
    }

    res.locals.inventoryItem = results[0];
    next();
  };

  inventoryModel.selectInventoryItemById(data, callback);
};

//////////////////////////////////////////////////////
// CHECK PET EXISTS
//////////////////////////////////////////////////////
module.exports.checkPetExists = (req, res, next) => {
  const data = {
    pet_id: res.locals.useData.pet_id,
    user_id: res.locals.userId
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkPetExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "Pet not found or doesn't belong to you"
      });
    }

    res.locals.pet = results[0];
    next();
  };

  petsModel.selectPetById(data, callback);
};

//////////////////////////////////////////////////////
// APPLY ITEM EFFECT
//////////////////////////////////////////////////////
module.exports.applyItemEffect = (req, res, next) => {
  const item = res.locals.inventoryItem;
  const pet = res.locals.pet;
  const userId = res.locals.userId;

  const data = {
    pet_id: pet.pet_id,
    user_id: userId,
    happiness_boost: item.happiness_boost || 10,
    exp_boost: item.exp_boost || 0
  };

  const callback = (error) => {
    if (error) {
      console.error("Error applyItemEffect:", error);
      return res.status(500).json({ message: "Database error" });
    }

    // Calculate new values
    const newHappiness = Math.min(100, pet.happiness + data.happiness_boost);
    const newExp = pet.exp + data.exp_boost;
    const expNeeded = pet.level * 100;
    
    let levelUp = false;
    let newLevel = pet.level;
    let remainingExp = newExp;
    
    if (newExp >= expNeeded) {
      levelUp = true;
      newLevel = pet.level + 1;
      remainingExp = newExp - expNeeded;
    }

    res.locals.itemEffects = {
      happiness_increase: data.happiness_boost,
      exp_increase: data.exp_boost,
      level_up: levelUp,
      new_level: newLevel,
      message: "Item used successfully"
    };

    next();
  };

  inventoryModel.applyItemToPet(data, callback);
};

//////////////////////////////////////////////////////
// REMOVE INVENTORY ITEM
//////////////////////////////////////////////////////
//////////////////////////////////////////////////////
// REMOVE INVENTORY ITEM
//////////////////////////////////////////////////////
module.exports.removeInventoryItem = (req, res, next) => {
  let inventory_id;
  
  // Check where the inventory data comes from
  if (res.locals.useData && res.locals.useData.inventory_id) {
    // Called from inventory/use route
    inventory_id = res.locals.useData.inventory_id;
  } else if (res.locals.inventoryItem && res.locals.inventoryItem.inventory_id) {
    // Called from pets/add-exp route
    inventory_id = res.locals.inventoryItem.inventory_id;
  } else {
    return res.status(400).json({ 
      message: "Could not identify inventory item to remove" 
    });
  }
  
  const data = {
    inventory_id: inventory_id
  };
  
  const callback = (error) => {
    if (error) {
      console.error("Error removeInventoryItem:", error);
      return res.status(500).json({ message: "Database error" });
    }
    
    next();
  };
  
  inventoryModel.deleteInventoryItem(data, callback);
};
//////////////////////////////////////////////////////
// FINAL RESPONSE
//////////////////////////////////////////////////////
module.exports.sendUseItemResponse = (req, res) => {
  res.status(200).json({
    ...res.locals.itemEffects
  });
};