const challengesModel = require("../models/challengesModels");

//////////////////////////////////////////////////////
// CREATE CHALLENGE
//////////////////////////////////////////////////////
module.exports.createNewChallenge = (req, res) => {
  const { description, points } = req.body;

  if (!description || points === undefined) {
    return res.status(400).json({
      message: "description or points is missing"
    });
  }

  const data = {
    creator_id: res.locals.userId,
    description,
    points
  };

  const callback = (error, result) => {
    if (error) {
      console.error("Error createNewChallenge:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.status(201).json({
      challenge_id: result.insertId,
      description,
      creator_id: data.creator_id,
      points
    });
  };

  challengesModel.insertChallenge(data, callback);
};

//////////////////////////////////////////////////////
// READ ALL CHALLENGES
//////////////////////////////////////////////////////
module.exports.readAllChallenges = (req, res) => {
  const callback = (error, results) => {
    if (error) {
      console.error("Error readAllChallenges:", error);
      return res.status(500).json({ message: "Database error" });
    }
    res.status(200).json(results);
  };

  challengesModel.selectAllChallenges(callback);
};

//////////////////////////////////////////////////////
// DELETE CHALLENGE
//////////////////////////////////////////////////////
module.exports.deleteChallengeById = (req, res) => {
  const data = {
    challenge_id: req.params.challenge_id
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error deleteChallengeById:", error);
      
      // Handle foreign key constraint error
      if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
        return res.status(400).json({
          message: "Cannot delete challenge because it has been completed by users.",
          error_code: error.code,
          sql_state: error.sqlState
        });
      }
      
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({
        message: "Challenge not found"
      });
    }

    res.status(204).send();
  };

  challengesModel.deleteById(data, callback);
};

//////////////////////////////////////////////////////
// UPDATE CHALLENGE
//////////////////////////////////////////////////////
module.exports.updatechallengeById = (req, res) => {
  const { description, points } = req.body;

  if (!description || points === undefined) {
    return res.status(400).json({
      message: "description or points is missing"
    });
  }

  const data = {
    challenge_id: req.params.challenge_id,
    description,
    points
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error updatechallengeById:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({
        message: "Challenge not found"
      });
    }

    res.status(200).json({
      challenge_id: req.params.challenge_id,
      description,
      points
    });
  };

  challengesModel.updateById(data, callback);
};

//////////////////////////////////////////////////////
// READ COMPLETIONS FOR CHALLENGE
//////////////////////////////////////////////////////
module.exports.readCompletedById = (req, res) => {
  const data = {
    challenge_id: req.params.challenge_id
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error readCompletedById:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({
        message: "No user attempts found for this challenge"
      });
    }

    res.status(200).json(results);
  };

  challengesModel.getUsersByChallengeId(data, callback);
};

//////////////////////////////////////////////////////
// CHECK OWNERSHIP (JWT-BASED)
//////////////////////////////////////////////////////
module.exports.checkOwnership = (req, res, next) => {
  const data = {
    challenge_id: req.params.challenge_id,
    user_id: res.locals.userId // 🔐 JWT
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error checkOwnership:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(403).json({
        message: "Forbidden: You are not the owner of this challenge"
      });
    }

    next();
  };

  challengesModel.checkOwnership(data, callback);
};

//////////////////////////////////////////////////////
// REQUIRE ADMIN
//////////////////////////////////////////////////////
module.exports.requireAdmin = (req, res, next) => {
  if (res.locals.role !== "admin") {
    return res.status(403).json({
      message: "Admin access required"
    });
  }

  next();
};

//////////////////////////////////////////////////////
// ADMIN DELETE CHALLENGE (WITH COMPLETION HANDLING)
//////////////////////////////////////////////////////
module.exports.adminDeleteChallenge = (req, res) => {
  const data = { 
    challenge_id: req.params.challenge_id 
  };

  const callback = (error, result) => {
    if (error) {
      console.error("Error adminDeleteChallenge:", error);
      
      // Handle foreign key constraint error
      if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.errno === 1451) {
        return res.status(400).json({
          message: "Cannot delete challenge because it has been completed by users.",
          error_code: error.code,
          sql_state: error.sqlState,
          solution: "Use DELETE FROM usercompletion WHERE challenge_id = ? first, or add ON DELETE CASCADE to foreign key"
        });
      }
      
      return res.status(500).json({ message: "Database error" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Challenge not found"
      });
    }

    res.status(200).json({
      message: "Challenge deleted by admin"
    });
  };

  challengesModel.deleteById(data, callback);
};