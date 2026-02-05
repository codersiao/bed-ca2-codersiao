const pool = require("../services/db");

//////////////////////////////////////////////////////
// SELECT ALL BADGES
// Single responsibility: Get all badges from database
//////////////////////////////////////////////////////
module.exports.selectAllBadges = (callback) => {
  const SQLSTATEMENT = `
    SELECT 
      badge_id,
      name,
      description,
      badge_type,
      threshold_value,
      points_reward
    FROM Badge
    ORDER BY badge_type, threshold_value ASC;
  `;

  pool.query(SQLSTATEMENT, callback);
};

//////////////////////////////////////////////////////
// SELECT USER BADGES
// Single responsibility: Get user's earned badges
//////////////////////////////////////////////////////
module.exports.selectUserBadges = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      b.badge_id,
      b.name,
      b.description,
      b.badge_type,
      b.threshold_value,
      b.points_reward,
      ub.earned_at
    FROM UserBadge ub
    JOIN Badge b ON ub.badge_id = b.badge_id
    WHERE ub.user_id = ?
    ORDER BY ub.earned_at DESC;
  `;

  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

//////////////////////////////////////////////////////
// COUNT USER COMPLETIONS
// Single responsibility: Count user's completed challenges
//////////////////////////////////////////////////////
module.exports.countUserCompletions = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT COUNT(*) AS count
    FROM UserCompletion
    WHERE user_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

//////////////////////////////////////////////////////
// FIND ELIGIBLE BADGES
// Single responsibility: Find badges user qualifies for
//////////////////////////////////////////////////////
module.exports.findEligibleBadges = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      badge_id,
      name,
      description,
      badge_type,
      threshold_value,
      points_reward
    FROM Badge
    WHERE badge_type = 'completion_count'
      AND threshold_value <= ? 
      AND badge_id NOT IN (
        SELECT badge_id FROM UserBadge WHERE user_id = ?
      );
  `;

  const VALUES = [data.completionCount, data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// INSERT USER BADGE (SINGLE)
// Single responsibility: Insert one badge for user
//////////////////////////////////////////////////////
module.exports.insertUserBadge = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO UserBadge (user_id, badge_id, earned_at)
    VALUES (?, ?, NOW());
  `;

  pool.query(SQLSTATEMENT, [data.user_id, data.badge_id], (error, results) => {
    if (error) {
      // Handle duplicate entry gracefully
      if (error.code === 'ER_DUP_ENTRY') {
        console.log(`User ${data.user_id} already has badge ${data.badge_id}`);
        return callback(null, { duplicate: true });
      }
      return callback(error, null);
    }
    callback(null, results);
  });
};

//////////////////////////////////////////////////////
// INSERT USER BADGES (MULTIPLE)
// Single responsibility: Insert multiple badges for user
//////////////////////////////////////////////////////
module.exports.insertUserBadges = (userId, badges, callback) => {
  if (!badges || badges.length === 0) {
    return callback(null, []);
  }

  let completed = 0;
  const insertedBadges = [];
  const errors = [];

  badges.forEach((badge) => {
    const data = {
      user_id: userId,
      badge_id: badge.badge_id || badge.id
    };

    this.insertUserBadge(data, (error) => {
      completed++;
      
      if (error) {
        errors.push(error.message);
        console.error(`Failed to insert badge ${badge.badge_id}:`, error.message);
      } else {
        insertedBadges.push(badge);
      }

      if (completed === badges.length) {
        if (errors.length > 0) {
          callback(new Error(`Some badges failed: ${errors.join(', ')}`), insertedBadges);
        } else {
          callback(null, insertedBadges);
        }
      }
    });
  });
};

//////////////////////////////////////////////////////
// SELECT BADGE BY ID
// Single responsibility: Get single badge by ID
//////////////////////////////////////////////////////
module.exports.selectBadgeById = (badgeId, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      badge_id,
      name,
      description,
      badge_type,
      threshold_value,
      points_reward
    FROM Badge
    WHERE badge_id = ?;
  `;

  pool.query(SQLSTATEMENT, [badgeId], callback);
};

//////////////////////////////////////////////////////
// GET USER BADGE PROGRESS
// Single responsibility: Get user's badge progress
//////////////////////////////////////////////////////
module.exports.getUserBadgeProgress = (data, callback) => {
  // Get earned badges
  const earnedSQL = `
    SELECT 
      b.*,
      ub.earned_at
    FROM UserBadge ub
    JOIN Badge b ON ub.badge_id = b.badge_id
    WHERE ub.user_id = ?
    ORDER BY ub.earned_at DESC
  `;

  // Get available badges
  const availableSQL = `
    SELECT 
      b.*
    FROM Badge b
    WHERE b.badge_id NOT IN (
      SELECT badge_id FROM UserBadge WHERE user_id = ?
    )
    ORDER BY b.badge_type, b.threshold_value
  `;

  // Get completion count
  const completionSQL = `
    SELECT COUNT(*) AS completion_count
    FROM UserCompletion
    WHERE user_id = ?
  `;

  // Get total badges count
  const totalSQL = `SELECT COUNT(*) AS total_badges FROM Badge`;

  let earnedBadges = [];
  let availableBadges = [];
  let completionCount = 0;
  let totalBadges = 0;
  let completed = 0;

  const checkCompletion = () => {
    completed++;
    if (completed === 4) {
      callback(null, {
        earnedBadges: earnedBadges,
        availableBadges: availableBadges,
        completionCount: completionCount,
        totalBadges: totalBadges
      });
    }
  };

  // Execute all queries
  pool.query(earnedSQL, [data.user_id], (error, results) => {
    if (!error) earnedBadges = results;
    checkCompletion();
  });

  pool.query(availableSQL, [data.user_id], (error, results) => {
    if (!error) availableBadges = results;
    checkCompletion();
  });

  pool.query(completionSQL, [data.user_id], (error, results) => {
    if (!error && results[0]) completionCount = results[0].completion_count;
    checkCompletion();
  });

  pool.query(totalSQL, (error, results) => {
    if (!error && results[0]) totalBadges = results[0].total_badges;
    checkCompletion();
  });
};