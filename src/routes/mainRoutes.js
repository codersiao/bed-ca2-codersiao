const express = require('express');
const router = express.Router();


const completionRoutes = require('./completionRoutes');
const challengesRoutes = require('./challengesRoutes');
const usersRoutes = require('./usersRoutes');
const petsRoutes = require('./petsRoutes');
const badgesRoutes = require('./badgesRoutes');
const playerRoutes = require('./playerRoutes');
const shopRoutes = require('./shopRoutes');
const inventoryRoutes = require('./inventoryRoutes');


router.use('/completions', completionRoutes);
router.use('/challenges', challengesRoutes);
router.use('/users', usersRoutes);
router.use('/pets', petsRoutes);
router.use('/badges', badgesRoutes);
router.use('/player', playerRoutes);
router.use('/shop', shopRoutes);
router.use('/inventory', inventoryRoutes);
module.exports = router;
