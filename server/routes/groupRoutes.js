const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { isAuthenticated } = require('../middleware/authMiddleware');

router.post('/', isAuthenticated, groupController.createGroup);
router.post('/join', isAuthenticated, groupController.joinGroup);
router.get('/my-group', isAuthenticated, groupController.getMyGroup);

module.exports = router;