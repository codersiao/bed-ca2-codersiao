const pool = require('../services/db');

//////////////////////////////////////////////////////
// BASIC USER CRUD
//////////////////////////////////////////////////////

module.exports.selectUser = (callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM User;
  `;
  pool.query(SQLSTATEMENT, callback);
};

module.exports.selectById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM User
    WHERE id = ?;
  `;
  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

module.exports.deleteById = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM User
    WHERE id = ?;
  `;
  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

//////////////////////////////////////////////////////
// LOOKUPS (NO POINTS HERE)
//////////////////////////////////////////////////////

module.exports.findByUsername = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT id, username, email
    FROM User
    WHERE username = ?;
  `;
  pool.query(SQLSTATEMENT, [data.username], callback);
};

module.exports.findById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM User
    WHERE id = ?;
  `;
  pool.query(SQLSTATEMENT, [data.user_id], callback);
};


//////////////////////////////////////////////////////
// REGISTRATION & LOGIN
//////////////////////////////////////////////////////

module.exports.readUserByEmailAndUsername = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT email FROM User WHERE email = ?;
    SELECT username FROM User WHERE username = ?;
  `;
  const VALUES = [data.email, data.username];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

module.exports.register = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO User (username, email, password, role)
    VALUES (?, ?, ?, ?);
  `;
  const VALUES = [data.username, data.email, data.password, data.role];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

module.exports.login = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT id, username, email, password, role
    FROM User
    WHERE username = ?;
  `;
  pool.query(SQLSTATEMENT, [data.username], callback);
};


module.exports.updateUsernameById = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE User
    SET username = ?
    WHERE id = ?;
  `;

  const VALUES = [data.username, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};


//////////////////////////////////////////////////////
// GET PLAYER BY USER ID
//////////////////////////////////////////////////////
module.exports.getPlayerByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT points
    FROM Player
    WHERE user_id = ?;
  `;

  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};


module.exports.addPlayerPoints = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE Player
    SET points = points + ?
    WHERE user_id = ?;
  `;

  const VALUES = [data.points, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// ADD POINTS TO PLAYER
//////////////////////////////////////////////////////

module.exports.addPointsToPlayer = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE Player
    SET points = points + ?
    WHERE user_id = ?;
  `;
    const VALUES = [
      data.points,
      data.user_id
    ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// CREATE PLAYER FOR NEW USER
//////////////////////////////////////////////////////
module.exports.createPlayer = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO Player (user_id, points)
    VALUES (?, 0);
  `;

  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

module.exports.findById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT id as user_id, username, email, role, created_on as created_at
    FROM \`User\`
    WHERE id = ?;
  `;

  const VALUES = [data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};