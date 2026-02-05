const playerModel = require('../models/playerModels');

//////////////////////////////////////////////////////
//GET PLAYER POINTS
//////////////////////////////////////////////////////
module.exports.getPlayerPoints = (req, res, next) => {
  const userId = res.locals.userId;

  const callback = (error, results) => {
    if (error) {
      console.error("Error getPlayerPoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      res.locals.points = 0;
    } else {
      res.locals.points = results[0].points;
    }

    next();
  };

  playerModel.getPointsByUserId(userId, callback);
};

//////////////////////////////////////////////////////
//ADD PLAYER POINTS
//////////////////////////////////////////////////////
module.exports.addPlayerPoints = (req, res, next) => {
  const userId = res.locals.userId;
  const pointsToAdd = req.body.points;

  if (pointsToAdd === undefined || isNaN(pointsToAdd)) {
    return res.status(400).json({ message: "Invalid points value" });
  }

  const callback = (error) => {
    if (error) {
      console.error("Error addPlayerPoints:", error);
      return res.status(500).json({ message: "Database error" });
    }

    res.locals.message = "Points added successfully";
    next();
  };

  playerModel.addPointsByUserId(userId, pointsToAdd, callback);
};

//////////////////////////////////////////////////////
// FINAL RESPONSE HANDLER
//////////////////////////////////////////////////////
module.exports.sendPlayerResponse = (req, res) => {
  if (res.locals.points !== undefined) {
    return res.status(200).json({ points: res.locals.points });
  }

  return res.status(200).json({ message: res.locals.message });
};
