const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User'); // Schema from previous prompt
const Household = require('../models/Household');

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    // 1. Create a new Household container
    const newHousehold = new Household({ name: `${name}'s Household` });
    const household = await newHousehold.save();

    user = new User({ name, email, passwordHash: password, householdId: household._id });
    
    // 2. Hash Password
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);
    await user.save();

    // 3. Add user as member to the household
    household.members.push(user._id);
    await household.save();

    // 4. Return JWT
    const payload = { user: { id: user._id, householdId: household._id } };
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '7d' }, (err, token) => {
      if (err) throw err;
      res.json({ token });
    });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;