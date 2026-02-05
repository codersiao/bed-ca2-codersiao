const pool = require("../services/db");

//////////////////////////////////////////////////////
// SELECT INVENTORY BY USER
//////////////////////////////////////////////////////
module.exports.selectInventoryByUserId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT i.inventory_id, s.item_name, s.item_type,
           s.happiness_boost, s.exp_boost, s.item_id
    FROM inventory i
    JOIN shop_items s ON i.item_id = s.item_id
    WHERE i.user_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

//////////////////////////////////////////////////////
// SELECT INVENTORY ITEM BY ID
//////////////////////////////////////////////////////
module.exports.selectInventoryItemById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT i.inventory_id, i.user_id, i.item_id, s.item_name, 
           s.happiness_boost, s.exp_boost, s.item_type
    FROM inventory i
    JOIN shop_items s ON i.item_id = s.item_id
    WHERE i.inventory_id = ? AND i.user_id = ?;
  `;

  const VALUES = [data.inventory_id, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// SELECT INVENTORY ITEM BY USER ID AND ITEM ID
//////////////////////////////////////////////////////
module.exports.selectInventoryItemByUserIdAndItemId = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT i.inventory_id, i.user_id, i.item_id, s.item_name, 
           s.happiness_boost, s.exp_boost, s.item_type
    FROM inventory i
    JOIN shop_items s ON i.item_id = s.item_id
    WHERE i.user_id = ? AND i.item_id = ? 
    ORDER BY i.acquired_at ASC  -- Get the oldest item first
    LIMIT 1;
  `;

  const VALUES = [data.user_id, data.item_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// APPLY ITEM TO PET (UPDATED WITH LAST_FED_AT)
//////////////////////////////////////////////////////
module.exports.applyItemToPet = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet 
    SET 
      happiness = LEAST(100, happiness + ?),
      exp = exp + ?,
      last_fed_at = CASE 
        WHEN ? > 0 THEN NOW()
        ELSE last_fed_at 
      END
    WHERE pet_id = ? AND user_id = ?;
  `;

  const VALUES = [
    data.happiness_boost,
    data.exp_boost,
    data.happiness_boost,
    data.pet_id,
    data.user_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// DELETE INVENTORY ITEM
//////////////////////////////////////////////////////
module.exports.deleteInventoryItem = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM inventory
    WHERE inventory_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.inventory_id], callback);
};