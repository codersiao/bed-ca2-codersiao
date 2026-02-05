const pool = require("../services/db");

/* =======================
   PET SPECIES
======================= */

module.exports.selectAllSpecies = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      species_id,
      name,
      description,
      wellness_focus,
      rarity,
      adoption_cost
    FROM PetSpecies;
  `;

  pool.query(SQLSTATEMENT, callback);
};

module.exports.selectSpeciesById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      species_id,
      name,
      description,
      wellness_focus,
      rarity,
      adoption_cost
    FROM PetSpecies
    WHERE species_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.species_id], callback);
};

/* =======================
   USER PETS
======================= */

module.exports.insertUserPet = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO UserPet (user_id, species_id, pet_name)
    VALUES (?, ?, ?);
  `;

  const VALUES = [
    data.user_id,
    data.species_id,
    data.pet_name
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};



module.exports.selectUserPets = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      up.pet_id,
      up.user_id,
      up.pet_name,
      up.level,
      up.exp,
      up.happiness,
      up.created_at,
      ps.name AS species_name,
      ps.rarity,
      ps.wellness_focus
    FROM UserPet up
    JOIN PetSpecies ps ON up.species_id = ps.species_id
    WHERE up.user_id = ?
    ORDER BY up.created_at DESC;
  `;

  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

module.exports.selectPetById = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT
      up.pet_id,
      up.user_id,
      up.species_id,
      up.pet_name,
      up.level,
      up.exp,
      up.happiness,
      up.created_at,
      ps.name AS species_name,
      ps.rarity,
      ps.wellness_focus
    FROM UserPet up
    JOIN PetSpecies ps ON up.species_id = ps.species_id
    WHERE up.pet_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.pet_id], callback);
};

module.exports.renamePet = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET pet_name = ?
    WHERE pet_id = ?;
  `;

  const VALUES = [
    data.pet_name,
    data.pet_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

/* =======================
   PET PROGRESS
======================= */

module.exports.insertPetProgressLog = (data, callback) => {
  const SQLSTATEMENT = `
    INSERT INTO PetProgress
      (completion_id, pet_id, xp_earned, happiness_change)
    VALUES (?, ?, ?, ?);
  `;

  const VALUES = [
    data.completion_id,
    data.pet_id,
    data.xp_earned,
    data.happiness_change
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

/* =======================
   PLAYER (TX ONLY)
======================= */

module.exports.updatePlayerPointsTx = (data, connection, callback) => {
  const SQLSTATEMENT = `
    UPDATE Player
    SET points = ?
    WHERE user_id = ?;
  `;

  const VALUES = [
    data.points,
    data.user_id
  ];

  connection.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// UPDATE PLAYER POINTS
//////////////////////////////////////////////////////
module.exports.updatePlayerPoints = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE Player
    SET points = ?
    WHERE user_id = ?;
  `;

  const VALUES = [
    data.points,
    data.user_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// UPDATE PET PROGRESS (RESET XP ON LEVEL UP)
//////////////////////////////////////////////////////
module.exports.updatePetProgressWithReset = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET
      exp = ?,
      level = ?,
      happiness = LEAST(100, GREATEST(0, happiness + ?))
    WHERE pet_id = ?;
  `;

  const VALUES = [
    data.exp,
    data.level,
    data.happiness_change,
    data.pet_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};


module.exports.checkUserOwnsSpecies = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 1
    FROM userpet
    WHERE user_id = ? AND species_id = ?
    LIMIT 1
  `;

  const VALUES = [data.user_id, data.species_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};


//////////////////////////////////////////////////////
// CHECK PET CAN LEVEL UP
//////////////////////////////////////////////////////
module.exports.checkPetCanLevelUp = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT *,
           (level * 100) as exp_needed
    FROM UserPet
    WHERE pet_id = ? AND user_id = ?;
  `;

  const VALUES = [data.pet_id, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// ADD EXP TO PET
//////////////////////////////////////////////////////
module.exports.addExpToPet = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET exp = exp + ?,
        updated_at = NOW()
    WHERE pet_id = ? AND user_id = ?;
  `;

  const VALUES = [data.amount, data.pet_id, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// LEVEL UP PET
//////////////////////////////////////////////////////
module.exports.levelUpPet = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET 
      level = level + 1,
      exp = exp - ?,
      updated_at = NOW()
    WHERE pet_id = ? AND user_id = ?;
  `;

  const VALUES = [data.exp_needed, data.pet_id, data.user_id];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// SELECT PET WITH HAPPINESS CHECK
//////////////////////////////////////////////////////
module.exports.selectPetWithHappinessCheck = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      up.pet_id,
      up.user_id,
      up.pet_name,
      up.level,
      up.exp,
      up.happiness,
      up.last_fed_at,
      up.created_at,
      ps.name AS species_name,
      ps.rarity,
      ps.wellness_focus,
      TIMESTAMPDIFF(MINUTE, up.last_fed_at, NOW()) as minutes_since_fed
    FROM UserPet up
    JOIN PetSpecies ps ON up.species_id = ps.species_id
    WHERE up.user_id = ?;
  `;
  
  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

//////////////////////////////////////////////////////
// DELETE USER'S EXISTING PET
//////////////////////////////////////////////////////
module.exports.deleteUserExistingPet = (data, callback) => {
  const SQLSTATEMENT = `DELETE FROM UserPet WHERE user_id = ?;`;
  pool.query(SQLSTATEMENT, [data.user_id], callback);
};

//////////////////////////////////////////////////////
// UPDATE PET HAPPINESS
//////////////////////////////////////////////////////
module.exports.updatePetHappiness = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet 
    SET happiness = ?, last_fed_at = NOW() 
    WHERE pet_id = ?;
  `;
  
  pool.query(SQLSTATEMENT, [data.happiness, data.pet_id], callback);
};

//////////////////////////////////////////////////////
// DELETE PET (WHEN HAPPINESS REACHES 0)
//////////////////////////////////////////////////////
module.exports.deletePet = (data, callback) => {
  const SQLSTATEMENT = `DELETE FROM UserPet WHERE pet_id = ?;`;
  pool.query(SQLSTATEMENT, [data.pet_id], callback);
};


//////////////////////////////////////////////////////
// LEVEL UP PET WITH MULTIPLIER
//////////////////////////////////////////////////////
module.exports.levelUpPetWithMultiplier = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET 
      level = level + 1,
      exp = exp - ?,
      multiplier = LEAST(2.00, multiplier + 0.05) -- Increase multiplier by 5% each level, max 2.0
    WHERE pet_id = ? AND user_id = ?;
  `;

  const VALUES = [data.exp_needed, data.pet_id, data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

//////////////////////////////////////////////////////
// GET PET MULTIPLIER
//////////////////////////////////////////////////////
module.exports.getPetMultiplier = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT multiplier 
    FROM UserPet 
    WHERE pet_id = ? AND user_id = ?;
  `;

  pool.query(SQLSTATEMENT, [data.pet_id, data.user_id], callback);
};

/* =======================
   UPDATE PET PROGRESS WITH MULTIPLIER
======================= */
module.exports.updatePetProgressWithMultiplier = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET
      exp = ?,
      level = ?,
      happiness = LEAST(100, GREATEST(0, happiness + ?)),
      multiplier = ?
    WHERE pet_id = ?;
  `;

  const VALUES = [
    data.exp,
    data.level,
    data.happiness_change,
    data.multiplier || 1.00,
    data.pet_id
  ];

  pool.query(SQLSTATEMENT, VALUES, callback);
};

/* =======================
   RELEASE PET (DELETE BY ID)
======================= */
module.exports.deletePetById = (data, callback) => {
  const SQLSTATEMENT = `
    DELETE FROM UserPet 
    WHERE pet_id = ? AND user_id = ?;
  `;

  const VALUES = [data.pet_id, data.user_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

/* =======================
   UPDATE PET EXP ONLY
======================= */
module.exports.updatePetExp = (data, callback) => {
  const SQLSTATEMENT = `
    UPDATE UserPet
    SET exp = exp + ?
    WHERE pet_id = ?;
  `;

  const VALUES = [data.exp, data.pet_id];
  pool.query(SQLSTATEMENT, VALUES, callback);
};

/* =======================
   GET PET WITH MULTIPLIER
======================= */
module.exports.selectPetWithMultiplier = (data, callback) => {
  const SQLSTATEMENT = `
    SELECT 
      up.*,
      ps.name AS species_name,
      ps.rarity,
      ps.wellness_focus,
      TIMESTAMPDIFF(MINUTE, up.last_fed_at, NOW()) as minutes_since_fed
    FROM UserPet up
    JOIN PetSpecies ps ON up.species_id = ps.species_id
    WHERE up.user_id = ?;
  `;
  
  pool.query(SQLSTATEMENT, [data.user_id], callback);
};