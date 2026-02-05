const userModel = require("../models/usersModels.js");

module.exports.readAllUser = (req, res, next) =>
{
    const callback = (error, results, fields) => {
        if (error) {
            console.error("Error readAllUser:", error);
            res.status(500).json(error);
        } 
        else res.status(200).json(results);
    }

    userModel.selectUser(callback);
};

module.exports.readUserById = (req, res, next) =>
{
    const data = {
        user_id: req.params.user_id
    }

    const callback = (error, results, fields) => {
        if (error) {
            console.error("Error readUserById:", error);
            res.status(500).json(error);
        } else {
            if(results.length == 0) 
            {
                res.status(404).json({
                    message: "User not found"
                });
            }
            else res.status(200).json(results[0]);
        }
    }

    userModel.selectById(data, callback);
};

module.exports.createNewUser = (req, res, next) =>
{
    if (req.body.username == undefined || req.body.username === "" ) {
        return res.status(400).json({
            message: "Error: username is empty or undefined"
        });
    }

    const data = {
        username: req.body.username,
        points: 0
    };

        const callback = (error, results, fields) => {
            if (error) {
                console.error("Error createNewUser:", error);
                res.status(500).json(error);
            } else {
                res.status(201).json(  {   
                    user_id: results.insertId,
                    username: req.body.username,
                    points: 0
                });
            }
        };

        userModel.insertSingle(data, callback);
    
};

module.exports.updateUserById = (req, res, next) =>
{
    if(req.body.username == undefined || req.body.points == undefined)
    {
        res.status(400).json({
            message: "Error: Points or username is undefined"
        });
        return;
    }

    const data = {
        user_id: req.params.user_id,
        username: req.body.username,
        points: req.body.points
    };
        const callback = (error, results, fields) => {
            if (error) {
                console.error("Error updateUserById:", error);
                return res.status(500).json(error);
            }

            if (results.affectedRows == 0) {
                return res.status(404).json({
                    message: "User not found"
                });
            }

            return res.status(200).json({
            user_id: req.params.user_id,
            username: req.body.username,
            points: req.body.points
            });
        };

        userModel.updateById(data, callback);
};

module.exports.deleteUserById = (req, res, next) =>
{
    const data = {
        user_id: req.params.user_id
    }

    const callback = (error, results, fields) => {
        if (error) {
            console.error("Error deleteUserById:", error);
            res.status(500).json(error);
        } else {
            if(results.affectedRows == 0) 
            {
                res.status(404).json({
                    message: "User not found"
                });
            }
            else res.status(204).send(); // 204 No Content            
        }
    }

    userModel.deleteById(data, callback);
};

module.exports.checkDuplicateUsername = (req, res, next) =>
{
    const data = {
        username: req.body.username
    };

    const callback = (error, results, fields) => {
        if (error) {
            console.error("Error checkDuplicateUsername:", error);
            return res.status(500).json(error);
        }

        if (results.length > 0) {
            return res.status(409).json({
                message: "Error: username already exists"
            });
        }

        next();  
    };

    userModel.findByUsername(data, callback);
};


//////////////////////////////////////////////////////
// CONTROLLER FOR LOGIN
//////////////////////////////////////////////////////
module.exports.login = (req, res, next) => {
  try {
    const requiredFields = ["username", "password"];

    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({
          message: `${field} is undefined or empty`
        });
      }
    }

    const data = {
      username: req.body.username
    };

    const callback = (error, results) => {
      if (error) {
        console.error("Error login callback:", error);
        return res.status(500).json(error);
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "User not found" });
      }

      // ✅ REQUIRED FOR JWT
      res.locals.userId = results[0].id;
      res.locals.role = results[0].role;        
      res.locals.hash = results[0].password;
      res.locals.password = req.body.password;
      res.locals.message = "Login successful";

      next(); // bcrypt → jwt
    };

    userModel.login(data, callback);
  } catch (error) {
    console.error("Error login:", error);
    return res.status(500).json(error);
  }
};

//////////////////////////////////////////////////////
// CONTROLLER FOR Checking existing username or email
//////////////////////////////////////////////////////
module.exports.checkUsernameOrEmailExist = (req, res, next) => {
    try {
        const requiredFields = ['username', 'email'];

        for (const field of requiredFields) {
            if (req.body[field] === undefined || req.body[field] === "") {
                res.status(400).json({ message: `${field} is undefined or empty` });
                return;
            }
        };
    
        const data = {
            email: req.body.email,
            username: req.body.username
        };

        const callback = (error, results) => {
            if(error){
                console.error("Error readUserByEmailAndUsername callback: ", error);
                res.status(500).json(error);
            } else {
                if(results[1].length != 0 || results[0].length != 0){
                    res.status(409).json({message: "Username or email already exists"});
                } else {
                    next();
                }
            }
        };

        userModel.readUserByEmailAndUsername(data, callback);

    } catch (error) {
        console.error("Error readUserByEmailAndUsername: ", error);
        res.status(500).json(error);
    }

};

//////////////////////////////////////////////////////
// CONTROLLER FOR REGISTER
//////////////////////////////////////////////////////
module.exports.register = (req, res, next) => {
  try {
    const data = {
      email: req.body.email,
      username: req.body.username,
      password: res.locals.hash,
      role: "user"                  
    };

    const callback = (error, results) => {
      if (error) {
        console.error("Error register callback:", error);
        return res.status(500).json(error);
      }

      res.locals.userId = results.insertId;
      res.locals.role = "user";       
      res.locals.message = "Signup successful";

      next();
    };

    userModel.register(data, callback);
  } catch (error) {
    console.error("Error register:", error);
    return res.status(500).json(error);
  }
};

//////////////////////////////////////////////////////
// READ MY PROFILE
//////////////////////////////////////////////////////
module.exports.readMyProfile = (req, res) => {
  const userId = res.locals.userId;

  const callback = (error, results) => {
    if (error) {
      console.error("Error readMyProfile:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json(results[0]);
  };

  userModel.selectById({ user_id: userId }, callback);
};

//////////////////////////////////////////////////////
// UPDATE MY PROFILE
//////////////////////////////////////////////////////
module.exports.updateMyProfile = (req, res) => {
  const userId = res.locals.userId;

  if (req.body.username === undefined || req.body.username === "") {
    return res.status(400).json({
      message: "Username is undefined or empty"
    });
  }

  const data = {
    user_id: userId,
    username: req.body.username
  };

  const callback = (error, results) => {
    if (error) {
      console.error("Error updateMyProfile:", error);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.affectedRows === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      user_id: userId,
      username: data.username
    });
  };

  userModel.updateUsernameById(data, callback);
};


//////////////////////////////////////////////////////
// DELETE MY ACCOUNT
//////////////////////////////////////////////////////
module.exports.deleteMyAccount = (req, res) => {
  const userId = res.locals.userId;

  const callback = (error) => {
    if (error) {
      console.error("Error deleteMyAccount:", error);
      return res.status(500).json({ message: "Database error" });
    }

    return res.status(204).send();
  };

  userModel.deleteById({ user_id: userId }, callback);
};

//////////////////////////////////////////////////////
// CREATE PLAYER AFTER REGISTRATION
//////////////////////////////////////////////////////
module.exports.createPlayerForUser = (req, res, next) => {
  const data = { user_id: res.locals.userId };

  const callback = (error) => {
    if (error) {
      console.error("Error createPlayerForUser:", error);
      return res.status(500).json({
        message: "Failed to create player profile"
      });
    }

    next();
  };

  userModel.createPlayer(data, callback);
};
