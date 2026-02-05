const pool = require("../services/db");

////////////////////////////////////////////////////////////
 // Get player points by user ID
///////////////////////////////////////////////////////////
module.exports.getPointsByUserId = (userId, callback) => {
  const SQLSTATEMENT = `
    SELECT points
    FROM Player
    WHERE user_id = ?;
  `;
  pool.query(SQLSTATEMENT, [userId], callback);
};
////////////////////////////////////////////////////////////
 //Add points to player
///////////////////////////////////////////////////////////
module.exports.addPointsByUserId = (userId, points, callback) => {
  const SQLSTATEMENT = `
    UPDATE Player
    SET points = points + ?
    WHERE user_id = ?;
  `;
  pool.query(SQLSTATEMENT, [points, userId], callback);
};
