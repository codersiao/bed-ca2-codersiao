const completionModel = require('../models/completionModels');
const userModel = require('../models/usersModels');
const petsModels = require('../models/petsModels');

//////////////////////////////////////////////////////
// VALIDATE INPUT
//////////////////////////////////////////////////////
module.exports.validateCompletionInput = (req, res, next) => {
  const challenge_id = req.body.challenge_id;
  const details = req.body.details;

  if (!challenge_id || !details || details.trim() === "") {
    return res.status(400).json({
      message: "challenge_id or details is missing"
    });
  }

  res.locals.completionData = {
    challenge_id,
    user_id: res.locals.userId,
    details
  };

  next();
};

//////////////////////////////////////////////////////
// CHECK CHALLENGE EXISTS
//////////////////////////////////////////////////////
module.exports.checkChallengeExists = (req, res, next) => {
  const data = { challenge_id: res.locals.completionData.challenge_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkChallengeExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Challenge not found" });
    }

    res.locals.challenge = results[0];
    next();
  };

  completionModel.selectChallengeById(data, callback);
};

//////////////////////////////////////////////////////
// CHECK NOT COMPLETED TODAY 
//////////////////////////////////////////////////////
module.exports.checkNotCompletedToday = (req, res, next) => {
  const data = {
    challenge_id: res.locals.completionData.challenge_id,
    user_id: res.locals.userId
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkNotCompletedToday:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length > 0) {
      return res.status(409).json({
        message: "Challenge already completed today"
      });
    }

    next();
  };

  completionModel.checkCompletionToday(data, callback);
};

//////////////////////////////////////////////////////
// COMPLETE CHALLENGE WITH PET MULTIPLIER
//////////////////////////////////////////////////////
module.exports.insertCompletion = (req, res, next) => {
  const challenge_id = res.locals.completionData.challenge_id;
  const details = res.locals.completionData.details;
  const user_id = res.locals.userId;
  
  // First get user's pet for multiplier
  const getPetCallback = (petError, petResults) => {
    if (petError) {
      console.error("Error getting pet multiplier:", petError);
      // Continue without multiplier
      return insertWithoutMultiplier();
    }

    let multiplier = 1.00;
    let pet_id = null;
    let petExpGain = 10; // Base EXP for completing challenge
    
    if (petResults.length > 0) {
      const pet = petResults[0];
      // CHANGE: Use pet level as multiplier (level 1 = 1x, level 2 = 2x, etc.)
      multiplier = pet.level || 1.00;  // <-- CHANGED FROM pet.multiplier
      pet_id = pet.pet_id;
      
      // Give EXP to pet
      const updatedExp = parseInt(pet.exp) + petExpGain;
      const expNeeded = pet.level * 100;
    
      
      if (updatedExp >= expNeeded) {
        // Pet can level up
        const newLevel = pet.level + 1;
        const remainingExp = updatedExp - expNeeded;
        

        
        // Update pet with new level (no separate multiplier needed)
        petsModels.updatePetProgress({
          pet_id: pet_id,
          exp: remainingExp,
          level: newLevel,
          happiness_change: 0
          // Note: No multiplier column update since multiplier = level
        }, (updateError) => {
          if (updateError) {
            console.error("Error leveling up pet:", updateError);
          } else {
            console.log("Pet leveled up to level", newLevel);
          }
        });
      } else {
        // Just update EXP
        petsModels.updatePetExp({
          pet_id: pet_id,
          exp: petExpGain
        }, (updateError) => {
          if (updateError) {
            console.error("Error updating pet EXP:", updateError);
          }
        });
      }
    }
    
    // Calculate points with multiplier
    const basePoints = res.locals.challenge.points;
    const multipliedPoints = Math.floor(basePoints * multiplier);
    const bonusPoints = multipliedPoints - basePoints;
    
    
    const data = {
      challenge_id,
      user_id,
      details,
      points: multipliedPoints  // Store multiplied points
    };

    const insertCallback = (error, result) => {
      if (error) {
        console.error("Error insertCompletion:", error);
        return res.status(500).json({ message: "Database error" });
      }

      // Store all data for next middleware
      res.locals.completion_id = result.insertId;
      res.locals.base_points = basePoints;
      res.locals.multiplied_points = multipliedPoints;  
      res.locals.bonus_points = bonusPoints;
      res.locals.multiplier = multiplier.toFixed(2);
      res.locals.pet_id = pet_id;
      
      // Also store challenge points for addCompletionPoints
      res.locals.challenge_points = basePoints;
      

      
      next();
    };

    completionModel.insertCompletion(data, insertCallback);
  };
  
  // Helper function for when pet fetch fails
  function insertWithoutMultiplier() {
    const data = {
      challenge_id,
      user_id,
      details,
      points: res.locals.challenge.points
    };

    const insertCallback = (error, result) => {
      if (error) {
        console.error("Error insertCompletion:", error);
        return res.status(500).json({ message: "Database error" });
      }

      // Store all data for next middleware
      res.locals.completion_id = result.insertId;
      res.locals.base_points = res.locals.challenge.points;
      res.locals.multiplied_points = res.locals.challenge.points;
      res.locals.challenge_points = res.locals.challenge.points;  
      res.locals.bonus_points = 0;
      res.locals.multiplier = "1.00";
      
      next();
    };

    completionModel.insertCompletion(data, insertCallback);
  }
  
  // Get user's pet
  petsModels.selectPetWithMultiplier({ user_id }, getPetCallback);
};

//////////////////////////////////////////////////////
// ADD POINTS TO PLAYER (WITH MULTIPLIER)
//////////////////////////////////////////////////////
module.exports.addCompletionPoints = (req, res, next) => {
  // Get the points that were calculated with multiplier
  const pointsToAdd = res.locals.multiplied_points;
  
  
  if (!pointsToAdd || pointsToAdd <= 0) {
    console.error("No valid points to add to user!");
    return next(); // Skip but don't fail
  }
  
  const data = {
    user_id: res.locals.userId,
    points: pointsToAdd
  };

  const callback = (error) => {
    if (error) {
      console.error("Error addCompletionPoints:", error);
      // Don't fail the request, just log it
      console.log("Failed to update user points but completion was recorded");
    } else {
      console.log("Successfully added", pointsToAdd, "points to user");
    }
    next(); 
  };

  userModel.addPlayerPoints(data, callback);
};
//////////////////////////////////////////////////////
// CHECK NOT COMPLETED BEFORE (24 HOUR COOLDOWN)
//////////////////////////////////////////////////////
module.exports.checkNotCompletedBefore = (req, res, next) => {
  const data = {
    challenge_id: res.locals.completionData.challenge_id,
    user_id: res.locals.userId
  };

  const COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkNotCompletedBefore:", error);
      return res.status(500).json({
        message: "Database error"
      });
    }

    // Never completed before → allow
    if (results.length === 0) {
      return next();
    }

    const lastCompletedAt = new Date(results[0].created_at).getTime();
    const now = Date.now();

    if (now - lastCompletedAt < COOLDOWN_MS) {
      const hoursLeft = Math.ceil((COOLDOWN_MS - (now - lastCompletedAt)) / (60 * 60 * 1000));
      return res.status(429).json({
        message: `You have completed this challenge recently. Please wait ${hoursLeft} hours before completing it again.`
      });
    }

    next(); 
  };

  completionModel.getLastCompletion(data, callback);
};

//////////////////////////////////////////////////////
// READ MY COMPLETIONS
//////////////////////////////////////////////////////
module.exports.readMyCompletions = (req, res) => {
  const data = { user_id: res.locals.userId };

  completionModel.selectUserCompletions(data, (error, results) => {
    if (error) {
      console.error("Error readMyCompletions:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json(results);
  });
};

//////////////////////////////////////////////////////
// SEND COMPLETION RESPONSE
//////////////////////////////////////////////////////
module.exports.sendCompletionResponse = (req, res, next) => {
  // Ensure multiplier is a number
  const multiplier = parseFloat(res.locals.multiplier) || 1.00;
  
  // Ensure points are numbers
  const base_points = parseInt(res.locals.base_points) || 0;
  const multiplied_points = parseInt(res.locals.multiplied_points) || base_points;
  const bonus_points = parseInt(res.locals.bonus_points) || 0;

  
  res.status(201).json({
    message: 'Challenge completed successfully',
    completion_id: res.locals.completion_id,
    points_earned: multiplied_points,
    base_points: base_points,
    multiplier: multiplier.toFixed(2),
    bonus_points: bonus_points,
    pet_id: res.locals.pet_id || null
  });
};

//////////////////////////////////////////////////////
// VALIDATE REVIEW INPUT
//////////////////////////////////////////////////////
module.exports.validateReviewInput = (req, res, next) => {
  const { challenge_id, rating, comment } = req.body;

  if (!challenge_id || !rating || !comment || comment.trim() === "") {
    return res.status(400).json({
      message: "challenge_id, rating or comment is missing"
    });
  }

  if (rating < 1 || rating > 5) {
    return res.status(400).json({
      message: "Rating must be between 1 and 5"
    });
  }

  res.locals.reviewData = {
    user_id: res.locals.userId,
    challenge_id,
    rating,
    comment
  };

  next();
};

//////////////////////////////////////////////////////
// CREATE COMPLETION REVIEW
//////////////////////////////////////////////////////
module.exports.createCompletionReview = (req, res) => {
  const data = res.locals.reviewData;

  const callback = (error) => {
    if (error) {
      console.error("Error createReview:", error);

      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "You have already reviewed this challenge"
        });
      }

      return res.status(500).json({
        message: "Database error"
      });
    }

    res.status(201).json({
      message: "Review submitted successfully"
    });
  };

  completionModel.insertReview(data, callback);
};

//////////////////////////////////////////////////////
// CHECK COMPLETION BELONGS TO USER
//////////////////////////////////////////////////////
module.exports.checkCompletionBelongsToUser = (req, res, next) => {
  const data = {
    completion_id: req.params.completion_id,
    user_id: res.locals.userId
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkCompletionBelongsToUser:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(403).json({
        message: "You are not allowed to review this completion"
      });
    }

    next();
  };

  completionModel.selectCompletionByIdAndUser(data, callback);
};

//////////////////////////////////////////////////////
// CHECK REVIEW BELONGS TO USER
//////////////////////////////////////////////////////
module.exports.checkReviewOwner = (req, res, next) => {
  const data = {
    review_id: req.params.review_id,
    user_id: res.locals.userId
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkReviewOwner:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(403).json({
        message: "You can only edit your own review"
      });
    }

    next();
  };

  completionModel.selectReviewByIdAndUser(data, callback);
};
//////////////////////////////////////////////////////
// CHECK REVIEW EXISTS
//////////////////////////////////////////////////////
module.exports.checkReviewExists = (req, res, next) => {
  const review_id = req.params.review_id;

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkReviewExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ 
        message: "Review not found" 
      });
    }

    next();
  };

  completionModel.selectReviewById(review_id, callback);
};

//////////////////////////////////////////////////////
// UPDATE REVIEW
//////////////////////////////////////////////////////
module.exports.updateReview = (req, res) => {
  const { rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5 || !comment || comment.trim() === "") {
    return res.status(400).json({
      message: "Invalid rating or comment"
    });
  }

  const data = {
    review_id: req.params.review_id,
    rating,
    comment
  };

  const callback = (error) => {
    if (error) {
      console.error("Error updateReview:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json({
      message: "Review updated successfully"
    });
  };

  completionModel.updateReview(data, callback);
};

//////////////////////////////////////////////////////
// DELETE REVIEW
//////////////////////////////////////////////////////
module.exports.deleteReview = (req, res) => {
  const review_id = req.params.review_id;
  const user_id = res.locals.userId;

  const data = { review_id, user_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error deleteReview:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ 
        message: "Review not found or you don't have permission" 
      });
    }

    res.status(200).json({
      message: "Review deleted successfully"
    });
  };

  completionModel.deleteReview(data, callback);
};

//////////////////////////////////////////////////////
// DELETE REVIEW
//////////////////////////////////////////////////////
module.exports.deleteReview = (req, res) => {
  const review_id = req.params.review_id;
  const user_id = res.locals.userId;

  const data = { review_id, user_id };

  const callback = (error, results) => {
    if (error) {
      console.error("Error deleteReview:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ 
        message: "Review not found or you don't have permission" 
      });
    }

    res.status(200).json({
      message: "Review deleted successfully"
    });
  };

  completionModel.deleteReview(data, callback);
};

//////////////////////////////////////////////////////
// CHECK REVIEW EXISTS
//////////////////////////////////////////////////////
module.exports.checkReviewExists = (req, res, next) => {
  const review_id = req.params.review_id;

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkReviewExists:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ 
        message: "Review not found" 
      });
    }

    next();
  };

  completionModel.selectReviewById(review_id, callback);
};

//////////////////////////////////////////////////////
// GET USER COMPLETIONS WITH REVIEWS (UPDATED)
//////////////////////////////////////////////////////
module.exports.readMyCompletionsWithReviews = (req, res) => {
  const user_id = res.locals.userId;

  completionModel.getUserCompletionsWithReviews(user_id, (error, results) => {
    if (error) {
      console.error("Error readMyCompletionsWithReviews:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json(results);
  });
};