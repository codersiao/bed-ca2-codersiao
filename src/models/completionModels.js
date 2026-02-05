const pool = require('../services/db');

//////////////////////////////////////////////////////
// SELECT CHALLENGE BY ID
//////////////////////////////////////////////////////
module.exports.selectChallengeById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT challenge_id, points
    FROM WellnessChallenge
    WHERE challenge_id = ?;
  `;

  const VALUES = [
    data.challenge_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// CHECK COMPLETION TODAY (CALENDAR DAY)
//////////////////////////////////////////////////////
module.exports.checkCompletionToday = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT completion_id
    FROM UserCompletion
    WHERE challenge_id = ?
      AND user_id = ?
      AND DATE(created_at) = CURDATE();
  `;

  const VALUES = [
    data.challenge_id,
    data.user_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// GET LAST COMPLETION TIME (FOR 5-MIN COOLDOWN)
//////////////////////////////////////////////////////
module.exports.getLastCompletion = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT created_at
    FROM UserCompletion
    WHERE challenge_id = ?
      AND user_id = ?
    ORDER BY created_at DESC
    LIMIT 1;
  `;

  const VALUES = [
    data.challenge_id,
    data.user_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// INSERT COMPLETION
//////////////////////////////////////////////////////
module.exports.insertCompletion = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO UserCompletion (challenge_id, user_id, details, points)
    VALUES (?, ?, ?, ?);
  `;

  const VALUES = [
    data.challenge_id,
    data.user_id,
    data.details,
    data.points
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

module.exports.insertReview = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO Reviews (user_id, challenge_id, rating, comment)
    VALUES (?, ?, ?, ?);
  `;

  const VALUES = [
    data.user_id,
    data.challenge_id,
    data.rating,
    data.comment
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

module.exports.selectCompletionByIdAndUser = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM UserCompletion
    WHERE completion_id = ?
      AND user_id = ?;
  `;

  const VALUES = [data.completion_id, data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// SELECT REVIEW BY ID AND USER
//////////////////////////////////////////////////////
module.exports.selectReviewByIdAndUser = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM Reviews
    WHERE review_id = ?
      AND user_id = ?;
  `;

  const VALUES = [data.review_id, data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// UPDATE REVIEW
//////////////////////////////////////////////////////
module.exports.updateReview = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE Reviews
    SET rating = ?, comment = ?
    WHERE review_id = ?;
  `;

  const VALUES = [data.rating, data.comment, data.review_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// SELECT USER COMPLETIONS
//////////////////////////////////////////////////////
module.exports.selectUserCompletions = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      completion_id,
      challenge_id,
      user_id,
      details,
      points,
      created_at
    FROM UserCompletion 
    WHERE user_id = ?
    ORDER BY created_at DESC;
  `;

  const VALUES = [data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};


//////////////////////////////////////////////////////
// DELETE REVIEW
//////////////////////////////////////////////////////
module.exports.deleteReview = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM Reviews 
    WHERE review_id = ? AND user_id = ?;
  `;

  const VALUES = [data.review_id, data.user_id];
  pool.query(SQLSTATEMENT, VALUES, (error, results) => {
    if (error) {
      return callback(error, null);
    }
    callback(null, results);
  });
};

//////////////////////////////////////////////////////
// SELECT REVIEW BY ID
//////////////////////////////////////////////////////
module.exports.selectReviewById = (review_id, callback) => {
  const SQLSTATEMENT = `
    SELECT * FROM Reviews 
    WHERE review_id = ?;
  `;

  pool.query(SQLSTATEMENT, [review_id], callback);
};

//////////////////////////////////////////////////////
// CHECK EXISTING REVIEW (PREVENT DUPLICATES)
//////////////////////////////////////////////////////
module.exports.checkExistingReview = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT * FROM Reviews 
    WHERE user_id = ? AND challenge_id = ?
    LIMIT 1;
  `;

  const VALUES = [data.user_id, data.challenge_id];
  pool.query(SQLSTATEMENT, VALUES, (error, results) => {
    if (error) {
      return callback(error, null);
    }
    callback(null, results[0] || null);
  });
};

//////////////////////////////////////////////////////
// GET USER COMPLETIONS WITH REVIEWS (JOINED)
//////////////////////////////////////////////////////
module.exports.getUserCompletionsWithReviews = (user_id, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      uc.completion_id,
      uc.challenge_id,
      uc.details,
      uc.points,
      uc.created_at,
      wc.description AS challenge_description,
      r.review_id,
      r.rating,
      r.comment,
      r.created_at AS review_created_at
    FROM UserCompletion uc
    LEFT JOIN WellnessChallenge wc ON uc.challenge_id = wc.challenge_id
    LEFT JOIN Reviews r ON uc.challenge_id = r.challenge_id AND r.user_id = ?
    WHERE uc.user_id = ?
    ORDER BY uc.created_at DESC;
  `;

  const VALUES = [user_id, user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};