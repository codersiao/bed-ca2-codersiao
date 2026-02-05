const pool = require('../services/db');

//////////////////////////////////////////////////////
// READ ALL CHALLENGES
//////////////////////////////////////////////////////
module.exports.selectAllChallenges = (callback) => {
  const SQLSTATEMENT = `
    SELECT 
      wc.challenge_id, 
      wc.description, 
      wc.creator_id, 
      wc.points,
      u.username as creator_name,
      AVG(r.rating) as average_rating,
      COUNT(r.review_id) as total_reviews
    FROM WellnessChallenge wc
    LEFT JOIN \`User\` u ON wc.creator_id = u.id
    LEFT JOIN reviews r ON wc.challenge_id = r.challenge_id
    GROUP BY wc.challenge_id
    ORDER BY wc.challenge_id DESC;
  `;

  pool.query(SQLSTATEMENT, callback);
};

//////////////////////////////////////////////////////
// CREATE CHALLENGE
//////////////////////////////////////////////////////
module.exports.insertChallenge = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO WellnessChallenge (creator_id, description, points)
    VALUES (?, ?, ?);
  `;
  
  const VALUES = [data.creator_id, data.description, data.points];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// UPDATE CHALLENGE
//////////////////////////////////////////////////////
module.exports.updateById = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE WellnessChallenge 
    SET description = ?, points = ?
    WHERE challenge_id = ?;
  `;

  const VALUES = [data.description, data.points, data.challenge_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// DELETE CHALLENGE
//////////////////////////////////////////////////////
module.exports.deleteById = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM WellnessChallenge 
    WHERE challenge_id = ?;
  `;

  const VALUES = [data.challenge_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// GET USER'S CHALLENGES
//////////////////////////////////////////////////////
module.exports.getByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      challenge_id, 
      description, 
      creator_id, 
      points
    FROM WellnessChallenge 
    WHERE creator_id = ?
    ORDER BY challenge_id DESC;
  `;

  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// CHECK OWNERSHIP
//////////////////////////////////////////////////////
module.exports.checkOwnership = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 1 
    FROM WellnessChallenge 
    WHERE challenge_id = ? AND creator_id = ?;
  `;

  const VALUES = [data.challenge_id, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// GET CHALLENGE BY ID
//////////////////////////////////////////////////////
module.exports.findById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      challenge_id, 
      description, 
      creator_id, 
      points
    FROM WellnessChallenge 
    WHERE challenge_id = ?;
  `;

  const VALUES = [data.challenge_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};