const badgesModel = require("../models/badgesModels");
const userModel = require("../models/usersModels");

//////////////////////////////////////////////////////
// READ ALL BADGES
// Single responsibility: Get all badges
//////////////////////////////////////////////////////
module.exports.readAllBadges = (req, res, next) => {
  const callback = (error, results) => {
    if (error) {
      console.error("Error readAllBadges:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json(results);
  };

  badgesModel.selectAllBadges(callback);
};

//////////////////////////////////////////////////////
// READ USER BADGES
// Single responsibility: Get user's earned badges
//////////////////////////////////////////////////////
module.exports.readUserBadges = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error readUserBadges:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.status(200).json(results);
  };

  badgesModel.selectUserBadges(data, callback);
};

//////////////////////////////////////////////////////
// GET COMPLETION COUNT
// Single responsibility: Get user's completion count
//////////////////////////////////////////////////////
module.exports.getCompletionCount = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error getCompletionCount:", error);
      return next(); // Continue without count
    }

    res.locals.completionCount = results[0]?.count || 0;
    next();
  };

  badgesModel.countUserCompletions(data, callback);
};

//////////////////////////////////////////////////////
// FIND ELIGIBLE BADGES
// Single responsibility: Find badges user qualifies for
//////////////////////////////////////////////////////
module.exports.findEligibleBadges = (req, res, next) => {
  const data = {
    completionCount: res.locals.completionCount || 0,
    user_id: res.locals.userId
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error findEligibleBadges:", error);
      res.locals.eligibleBadges = [];
    } else {
      res.locals.eligibleBadges = results || [];
    }
    
    next();
  };

  badgesModel.findEligibleBadges(data, callback);
};

//////////////////////////////////////////////////////
// INSERT USER BADGES
// Single responsibility: Insert badges into UserBadge table
//////////////////////////////////////////////////////
module.exports.insertUserBadges = (req, res, next) => {
  const badges = res.locals.eligibleBadges || [];

  if (badges.length === 0) {
    res.locals.newBadges = [];
    return next();
  }

  const callback = (error, insertedBadges) => {
    if (error) {
      console.error("Error inserting badges:", error.message);
      res.locals.newBadges = insertedBadges || [];
    } else {
      res.locals.newBadges = insertedBadges || [];
    }
    
    next();
  };

  badgesModel.insertUserBadges(res.locals.userId, badges, callback);
};

//////////////////////////////////////////////////////
// GRANT BONUS REWARD
// Single responsibility: Award bonus points from badges
//////////////////////////////////////////////////////
module.exports.grantBonusReward = (req, res, next) => {
  const badges = res.locals.newBadges || [];

  if (badges.length === 0) {
    res.locals.bonusPoints = 0;
    return next();
  }

  // Calculate total bonus points
  let totalPoints = 0;
  badges.forEach((badge) => {
    totalPoints += badge.points_reward || 0;
  });

  if (totalPoints === 0) {
    res.locals.bonusPoints = 0;
    return next();
  }

  const data = {
    user_id: res.locals.userId,
    points: totalPoints
  };

  const callback = (error) => {
    if (error) {
      console.error("Error granting bonus:", error);
      res.locals.bonusPoints = 0;
    } else {
      res.locals.bonusPoints = totalPoints;
    }
    
    next();
  };

  userModel.addPlayerPoints(data, callback);
};

//////////////////////////////////////////////////////
// GET BADGE BY ID
// Single responsibility: Get single badge details
//////////////////////////////////////////////////////
module.exports.getBadgeById = (req, res, next) => {
  const badgeId = req.params.id;

  const callback = (error, results) => {
    if (error) {
      console.error("Error getBadgeById:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Badge not found" });
    }

    res.status(200).json(results[0]);
  };

  badgesModel.selectBadgeById(badgeId, callback);
};

//////////////////////////////////////////////////////
// GET BADGE PROGRESS
// Single responsibility: Get user's badge progress
//////////////////////////////////////////////////////
module.exports.getBadgeProgress = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error, results) => {
    if (error) {
      console.error("Error getBadgeProgress:", error);
      return res.status(500).json({ message: "Database error" });
    }

    const progress = {
      earnedBadges: results.earnedBadges || [],
      availableBadges: results.availableBadges || [],
      completionCount: results.completionCount || 0,
      totalBadges: results.totalBadges || 0
    };

    res.status(200).json(progress);
  };

  badgesModel.getUserBadgeProgress(data, callback);
};

