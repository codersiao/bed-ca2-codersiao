const pool = require("../services/db");

//////////////////////////////////////////////////////
// SELECT ALL SHOP ITEMS
//////////////////////////////////////////////////////
module.exports.selectAllItems = (callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM shop_items;
  `;

  pool.query(SQLSTATEMENT, callback);
};

//////////////////////////////////////////////////////
// SELECT ITEM BY ID
//////////////////////////////////////////////////////
module.exports.selectItemById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT *
    FROM shop_items
    WHERE item_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.item_id], callback);
};

//////////////////////////////////////////////////////
// INSERT INVENTORY ITEM
//////////////////////////////////////////////////////
module.exports.insertInventoryItem = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO inventory (user_id, item_id)
    VALUES (?, ?);
  `;

  const VALUES = [data.user_id, data.item_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// DEDUCT PLAYER POINTS
//////////////////////////////////////////////////////
module.exports.deductPlayerPoints = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE Player
    SET points = points - ?
    WHERE user_id = ?;
  `;

  const VALUES = [data.points, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};
