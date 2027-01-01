const express = require('express');
const { getPlans } = require('../utils/plans');

// Public, so visitors can see prices before signing up
function createPlanRouter() {
  const router = express.Router();
  router.get('/', async (req, res) => {
    res.json({ plans: await getPlans() });
  });
  return router;
}

module.exports = createPlanRouter;
