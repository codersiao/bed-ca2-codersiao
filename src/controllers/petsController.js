const petsModels = require('../models/petsModels');
const userModel = require('../models/usersModels');
const inventoryModels = require('../models/inventoryModels');

//////////////////////////////////////////////////////
// READ ALL PET SPECIES (SHOP)
//////////////////////////////////////////////////////
module.exports.readAllSpecies = (req, res, next) => {
  const callback = (error, results) => {
    if (error) {
      console.error("Error readAllSpecies:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.locals.species = results;
    next();
  };

  petsModels.selectAllSpecies({}, callback);
};

//////////////////////////////////////////////////////
// VALIDATE ADOPT INPUT
//////////////////////////////////////////////////////
module.exports.validateAdoptPetInput = (req, res, next) => {
  const species_id = Number(req.body.species_id);

  if (!species_id) {
    return res.status(400).json({
      message: "species_id is required"
    });
  }

  res.locals.adoptData = {
    user_id: res.locals.userId,
    species_id,
    pet_name: req.body.pet_name
  };

  next();
};

//////////////////////////////////////////////////////
// CHECK SPECIES EXISTS
//////////////////////////////////////////////////////
module.exports.checkSpeciesExists = (req, res, next) => {
  const data = { species_id: res.locals.adoptData.species_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkSpeciesExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Species not found" });
    }

    res.locals.species = results[0];
    next();
  };

  petsModels.selectSpeciesById(data, callback);
};


//////////////////////////////////////////////////////
// CHECK USER HAS ENOUGH POINTS (ADOPT)
//////////////////////////////////////////////////////
module.exports.checkUserHasEnoughPoints = (req, res, next) => {
  if (res.locals.role === "admin") {
    return next();
  }
  
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkUserHasEnoughPoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (!results || results.length === 0) {
      return res.status(404).json({ message: "Player not found" });
    }

    const currentPoints = results[0].points;
    const cost = res.locals.species.adoption_cost;

    if (currentPoints < cost) {
      return res.status(400).json({
        message: "Insufficient points",
        required_points: cost,
        current_points: currentPoints
      });
    }

    res.locals.currentPoints = currentPoints;
    next();
  };

  userModel.getPlayerByUserId(data, callback);
};

//////////////////////////////////////////////////////
// DEDUCT POINTS (ADOPT)
//////////////////////////////////////////////////////
module.exports.deductPointsForAdoption = (req, res, next) => {
  if (res.locals.role === "admin") {
    return next();
  }
  
  const newPoints = res.locals.currentPoints - res.locals.species.adoption_cost;

  const data = {
    user_id: res.locals.userId,
    points: newPoints
  };

  const callback = (error) => {
    if (error) {
      console.error("Error deductPointsForAdoption:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.locals.remainingPoints = newPoints;
    next();
  };

  petsModels.updatePlayerPoints(data, callback);
};

//////////////////////////////////////////////////////
// ADOPT PET (REPLACES OLD PET)
//////////////////////////////////////////////////////
module.exports.adoptPet = (req, res, next) => {
  const data = {
    user_id: res.locals.userId,
    species_id: res.locals.adoptData.species_id,
    pet_name: res.locals.adoptData.pet_name
  };

  const deleteCallback = (deleteError) => {
    if (deleteError) {
      console.error("Error deleting existing pet:", deleteError);
      return res.status(500).json({ message: "Database error" });
    }

    const insertCallback = (insertError, result) => {
      if (insertError) {
        console.error("Error adoptPet:", insertError);
        return res.status(500).json({ message: "Database error" });
      }

      res.locals.pet_id = result.insertId;
      next();
    };

    petsModels.insertUserPet(data, insertCallback);
  };

  petsModels.deleteUserExistingPet({ user_id: data.user_id }, deleteCallback);
};

//////////////////////////////////////////////////////
// READ MY PETS WITH HAPPINESS CHECK & MULTIPLIER
//////////////////////////////////////////////////////
module.exports.readUserPets = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error readUserPets:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      res.locals.pets = [];
      return next();
    }

    const pet = results[0];
    const minutesSinceFed = pet.minutes_since_fed || 0;
    
    if (minutesSinceFed >= 5) {
      const decrements = Math.floor(minutesSinceFed / 5);
      const happinessDecrease = decrements * 10;
      const newHappiness = Math.max(0, pet.happiness - happinessDecrease);
      
      if (newHappiness <= 0) {
        const deleteCallback = (deleteError) => {
          if (deleteError) {
            console.error("Error deleting runaway pet:", deleteError);
          }
          res.locals.pets = [];
          res.locals.pet_ran_away = true;
          next();
        };
        
        petsModels.deletePet({ pet_id: pet.pet_id }, deleteCallback);
      } else {
        const updateCallback = (updateError) => {
          if (updateError) {
            console.error("Error updating pet happiness:", updateError);
          }
          pet.happiness = newHappiness;
          pet.minutes_since_fed = 0;
          pet.needs_feeding = true;
          pet.multiplier = pet.multiplier || 1.00;
          res.locals.pets = [pet];
          next();
        };
        
        petsModels.updatePetHappiness(
          { pet_id: pet.pet_id, happiness: newHappiness }, 
          updateCallback
        );
      }
    } else {
      pet.needs_feeding = false;
      // Ensure multiplier is included
      pet.multiplier = pet.multiplier || 1.00;
      res.locals.pets = [pet];
      next();
    }
  };

  petsModels.selectPetWithMultiplier(data, callback);
};

//////////////////////////////////////////////////////
// CHECK PET OWNERSHIP
//////////////////////////////////////////////////////
module.exports.checkPetOwnership = (req, res, next) => {
  const data = { pet_id: req.params.petId || req.params.pet_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkPetOwnership:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Pet not found" });
    }

    if (results[0].user_id !== res.locals.userId) {
      return res.status(403).json({ message: "You do not own this pet" });
    }

    res.locals.pet = results[0];
    next();
  };

  petsModels.selectPetById(data, callback);
};

//////////////////////////////////////////////////////
// RENAME PET
//////////////////////////////////////////////////////
module.exports.renamePet = (req, res, next) => {
  const pet_name = req.body.pet_name;

  if (!pet_name || pet_name.trim() === "") {
    return res.status(400).json({
      message: "pet_name is empty or undefined"
    });
  }

  const data = {
    pet_id: req.params.petId,
    pet_name
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error renamePet:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ message: "Pet not found" });
    }

    res.locals.petRename = {
      pet_id: req.params.petId,
      pet_name
    };

    next();
  };

  petsModels.renamePet(data, callback);
};

//////////////////////////////////////////////////////
// CHECK UPGRADE POINTS
//////////////////////////////////////////////////////
module.exports.checkUpgradePoints = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const BASE_COST = 10;
  const petLevel = res.locals.pet.level;
  const upgradeCost = BASE_COST * petLevel;

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkUpgradePoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (!results || results.length === 0) {
      return res.status(404).json({ message: "Player not found" });
    }

    const currentPoints = results[0].points;

    if (currentPoints < upgradeCost) {
      return res.status(400).json({
        message: "Insufficient points to upgrade pet",
        required_points: upgradeCost,
        current_points: currentPoints
      });
    }

    res.locals.currentPoints = currentPoints;
    res.locals.upgradeCost = upgradeCost;
    next();
  };

  userModel.getPlayerByUserId(data, callback);
};

//////////////////////////////////////////////////////
// DEDUCT UPGRADE POINTS
//////////////////////////////////////////////////////
module.exports.deductUpgradePoints = (req, res, next) => {
  const newPoints = res.locals.currentPoints - res.locals.upgradeCost;

  const data = {
    user_id: res.locals.userId,
    points: newPoints
  };

  const callback = (error) => {
    if (error) {
      console.error("Error deductUpgradePoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.locals.remainingPoints = newPoints;
    next();
  };

  petsModels.updatePlayerPoints(data, callback);
};


//////////////////////////////////////////////////////
// APPLY PET UPGRADE WITH MULTIPLIER
//////////////////////////////////////////////////////
module.exports.applyPetUpgrade = (req, res, next) => {
  const pet = res.locals.pet;

  const XP_GAIN = 20;
  const XP_THRESHOLD = pet.level * 100;

  let newExp = pet.exp + XP_GAIN;
  let newLevel = pet.level;
  let leveledUp = false;
  let newMultiplier = parseFloat(pet.multiplier) || 1.00;

  if (newExp >= XP_THRESHOLD) {
    newLevel += 1;
    newExp = newExp - XP_THRESHOLD; // Carry over excess EXP
    leveledUp = true;
    newMultiplier = Math.min(2.00, newMultiplier + 0.05); // 5% increase per level
  }

  const data = {
    pet_id: req.params.pet_id,
    exp: newExp,
    level: newLevel,
    happiness_change: 5,
    multiplier: newMultiplier
  };

  const callback = (error) => {
    if (error) {
      console.error("Error applyPetUpgrade:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.locals.upgradeResult = {
      pet_id: req.params.pet_id,
      previous_level: pet.level,
      new_level: newLevel,
      exp_after: newExp,
      leveled_up: leveledUp,
      happiness_gained: 5,
      points_spent: res.locals.upgradeCost,
      remaining_points: res.locals.remainingPoints,
      new_multiplier: newMultiplier.toFixed(2)
    };

    next();
  };

  petsModels.updatePetProgressWithMultiplier(data, callback);
};

//////////////////////////////////////////////////////
// VALIDATE ADD EXP INPUT
//////////////////////////////////////////////////////
module.exports.validateAddExpInput = (req, res, next) => {
  const { amount } = req.body;
  
  if (!amount || isNaN(amount)) {
    return res.status(400).json({ 
      message: "Valid amount is required" 
    });
  }
  
  res.locals.expData = {
    amount: parseInt(amount),
    pet_id: parseInt(req.params.petId),
    user_id: res.locals.userId
  };
  
  next();
};

//////////////////////////////////////////////////////
// CHECK PET EXISTS FOR EXP
//////////////////////////////////////////////////////
module.exports.checkPetExistsForExp = (req, res, next) => {
  const data = { 
    pet_id: res.locals.expData.pet_id, 
    user_id: res.locals.expData.user_id 
  };
  
  const callback = (error, results) => {
    if (error) {
      console.error("Error checkPetExistsForExp:", error);
      return res.status(500).json({ message: "Database error" });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Pet not found" });
    }
    
    res.locals.pet = results[0];
    next();
  };
  
  petsModels.selectPetById(data, callback);
};

//////////////////////////////////////////////////////
// ADD EXP TO PET - FIXED WITH INVENTORY CHECK
//////////////////////////////////////////////////////
module.exports.addExpToPet = (req, res, next) => {
  const pet = res.locals.pet;
  const amount = res.locals.expData.amount;
  const item_id = req.body.item_id; // Get item_id from request
  const user_id = res.locals.userId;
  
  // Validate item_id
  if (!item_id) {
    return res.status(400).json({ message: "Item ID is required" });
  }
  
  // First, find the inventory item
  const findInventoryCallback = (error, results) => {
    if (error) {
      console.error("Error finding inventory item:", error);
      return res.status(500).json({ message: "Database error finding inventory item" });
    }
    
    if (!results || results.length === 0) {
      return res.status(404).json({ message: "Item not found in inventory" });
    }
    
    const inventoryItem = results[0];
    
    // Store inventory item for next middleware
    res.locals.inventoryItem = inventoryItem;
    
    // Now calculate EXP and level up
    const currentExp = pet.exp;
    const currentLevel = pet.level;
    const newExp = currentExp + amount;
    const expNeeded = currentLevel * 100;
    
    let levelUp = false;
    let newLevel = currentLevel;
    let remainingExp = newExp;
    
    if (newExp >= expNeeded) {
      levelUp = true;
      newLevel = currentLevel + 1;
      remainingExp = newExp - expNeeded;
    }
    
    const data = {
      pet_id: pet.pet_id,
      exp: remainingExp,
      level: newLevel,
      happiness_change: 0
    };
    
    const updatePetCallback = (error) => {
      if (error) {
        console.error("Error addExpToPet:", error);
        return res.status(500).json({ message: "Database error updating pet" });
      }
      
      res.locals.expUpdate = {
        exp_gained: amount,
        new_exp: remainingExp,
        level_up: levelUp,
        new_level: newLevel,
        inventory_item: inventoryItem
      };
      
      next();
    };
    
    petsModels.updatePetProgressWithReset(data, updatePetCallback);
  };
  
  // Call the inventory model to find the item
  inventoryModels.selectInventoryItemByUserIdAndItemId(
    { user_id, item_id }, 
    findInventoryCallback
  );
};
//////////////////////////////////////////////////////
// GET UPDATED PET INFO
//////////////////////////////////////////////////////
module.exports.getUpdatedPetInfo = (req, res, next) => {
  const petId = res.locals.expData.pet_id;
  const userId = res.locals.expData.user_id;
  
  petsModels.selectPetById({ pet_id: petId, user_id: userId }, (error, results) => {
    if (error) {
      console.error("Error getUpdatedPetInfo:", error);
      return res.status(500).json({ message: "Database error" });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: "Pet not found" });
    }
    
    const updatedPet = results[0];
    
    res.status(200).json({
      message: "EXP updated successfully",
      pet: updatedPet,
      ...res.locals.expUpdate
    });
  });
};


//////////////////////////////////////////////////////
// FINAL RESPONSE HANDLER
//////////////////////////////////////////////////////
module.exports.sendPetsResponse = (req, res) => {
  if (res.locals.species) {
    return res.status(200).json(res.locals.species);
  }

  if (res.locals.pets) {
    // ADD THIS CHECK FOR RUNAWAY PET
    if (res.locals.pet_ran_away) {
      return res.status(200).json({
        message: "Your pet ran away due to neglect!",
        has_pet: false
      });
    }
    return res.status(200).json({
      pets: res.locals.pets,
      has_pet: res.locals.pets.length > 0
    });
  }

  if (res.locals.petRename) {
    return res.status(200).json(res.locals.petRename);
  }

  if (res.locals.upgradeResult) {
    return res.status(200).json({
      message: "Pet upgraded successfully",
      ...res.locals.upgradeResult
    });
  }

  if (res.locals.pet_id) {
    return res.status(201).json({
      message: "Pet adopted successfully",
      points_spent: res.locals.species.adoption_cost,
      remaining_points: res.locals.remainingPoints
    });
  }

  return res.status(200).json({ message: "Success" });
};

//////////////////////////////////////////////////////
// RELEASE PET
//////////////////////////////////////////////////////
module.exports.releasePet = (req, res, next) => {
  const pet_id = req.params.petId;
  const user_id = res.locals.userId;

  if (!pet_id) {
    return res.status(400).json({ message: "Pet ID is required" });
  }

  const data = { pet_id, user_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error releasing pet:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ message: "Pet not found or not owned by you" });
    }

    res.locals.releaseResult = {
      success: true,
      message: "Pet released successfully"
    };
    next();
  };

  petsModels.deletePetById(data, callback);
};