const express = require('express');
const facilityController = require('../controllers/facilityController');

const router = express.Router();

router.get('/', facilityController.getAllFacilities);
router.get('/available-slots', facilityController.getAvailableSlots);
router.get('/:maCumSan', facilityController.getFacilityDetails);


module.exports = router;
