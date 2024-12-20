const { readFile, writeFile } = require('../services/fileService');
const { sendLocationUpdate } = require('../utils/websocket');

const SHARED_LOCATIONS_FILE = './data/shared_locations.json';
const DATA_FILE = './data/locations.json';

function updateLocation(req, res) {
    const { user_id, latitude, longitude ,app_state} = req.body;

    if (!user_id || !latitude || !longitude) {
        return res.status(400).json({ error: 'Eksik parametreler' });
    }

    const newLocation = {
        id: Date.now(),
        user_id,
        latitude,
        longitude,
        created_at: new Date().toLocaleString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit', // İsterseniz saniyeyi de ekleyebilirsiniz
            hour12: false // 24 saat formatında göstermek için
        }),
        app_state:app_state
    };

    const locations = readFile(DATA_FILE);
    locations.push(newLocation);
    writeFile(DATA_FILE, locations);

    sendLocationUpdate(user_id, newLocation)

    res.status(201).json("Başarılı");
}

function shareLocation(req, res) {
    const { user_id, target_user_id, seconds } = req.body;
    console.log(user_id, target_user_id, seconds)
    if (!user_id || !target_user_id || !seconds) {
        return res.status(400).json({ error: 'Eksik parametreler' });
    }

    const sharedLocation = {
        user_id,
        target_user_id,
        seconds,
        created_at: new Date().toISOString(),
    };

    const sharedLocations = readFile(SHARED_LOCATIONS_FILE);
    sharedLocations.push(sharedLocation);
    writeFile(SHARED_LOCATIONS_FILE, sharedLocations);

    res.status(201).json("Başarılı");
}

function getSharedLocations(req, res) {
    const sharedLocations = readFile(SHARED_LOCATIONS_FILE);
    const currentTime = new Date();

    const result = sharedLocations
        .map(sharedLocation => {
            const createdAt = new Date(sharedLocation.created_at);
            const elapsedTime = (currentTime - createdAt) / 1000;
            const remainingTime = sharedLocation.seconds - elapsedTime;

            return {
                ...sharedLocation,
                remainingTime: Math.max(remainingTime, 0),
            };
        })
        .filter(sharedLocation => sharedLocation.remainingTime > 0);

    res.json(result);
}
function getSharedUserLocation(req, res) {
    const { user_id } = req.params;


    const sharedLocations = readFile('./data/shared_locations.json');
    const currentTime = new Date();


    const receivedLocations = sharedLocations.filter(sharedLocation => sharedLocation.target_user_id === user_id);


    const sentLocations = sharedLocations.filter(sharedLocation => sharedLocation.user_id === user_id);


    const receivedLocationsWithTime = receivedLocations.map(sharedLocation => {
        const createdAt = new Date(sharedLocation.created_at);
        const elapsedTime = (currentTime - createdAt) / 1000;
        const remainingTime = sharedLocation.seconds - elapsedTime;

        return {
            ...sharedLocation,
            remainingTime: Math.max(remainingTime, 0),
        };
    }).filter(sharedLocation => sharedLocation.remainingTime > 0);


    const uniqueReceivedLocations = receivedLocationsWithTime.reduce((acc, current) => {
        const existing = acc.find(item => item.target_user_id === current.target_user_id);
        if (!existing || current.remainingTime > existing.remainingTime) {
            acc = acc.filter(item => item.target_user_id !== current.target_user_id);
            acc.push(current);
        }
        return acc;
    }, []);


    const sentLocationsWithTime = sentLocations.map(sharedLocation => {
        const createdAt = new Date(sharedLocation.created_at);
        const elapsedTime = (currentTime - createdAt) / 1000;
        const remainingTime = sharedLocation.seconds - elapsedTime;

        return {
            ...sharedLocation,
            remainingTime: Math.max(remainingTime, 0),
        };
    }).filter(sharedLocation => sharedLocation.remainingTime > 0);


    const uniqueSentLocations = sentLocationsWithTime.reduce((acc, current) => {
        const existing = acc.find(item => item.target_user_id === current.target_user_id);
        if (!existing || current.remainingTime > existing.remainingTime) {
            acc = acc.filter(item => item.target_user_id !== current.target_user_id);
            acc.push(current);
        }
        return acc;
    }, []);


    res.json({
        receivedLocations: uniqueReceivedLocations,
        sentLocations: uniqueSentLocations,
    });
}
function getCurrentLocations(req, res) {
    const locations = readFile(DATA_FILE);

    const latestLocations = {};
    locations.forEach(location => {
        const { user_id, created_at } = location;

        if (!latestLocations[user_id] || new Date(created_at) > new Date(latestLocations[user_id].created_at)) {
            latestLocations[user_id] = location;
        }
    });

    const result = Object.values(latestLocations);

    res.json(result);
}


module.exports = { updateLocation, shareLocation, getSharedLocations, getSharedUserLocation, getCurrentLocations };
