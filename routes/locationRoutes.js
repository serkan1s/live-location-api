const express = require('express');
const router = express.Router();
const {updateLocation, shareLocation, getSharedLocations, getSharedUserLocation,getCurrentLocations } = require('../controllers/locationController');

router.post('/update-location', updateLocation);
router.post('/share-location', shareLocation);

router.get('/shared-locations', getSharedLocations);
router.get('/shared-user-location/:user_id', getSharedUserLocation);
router.get('/current-locations', getCurrentLocations);

module.exports = router;
