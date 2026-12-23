const EARTH_RADIUS_KM = 6371;

function distanceKm(a, b) {
  const toRadians = value => value * Math.PI / 180;
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function validLocation(location) {
  return location &&
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude)) &&
    Math.abs(Number(location.latitude)) <= 90 &&
    Math.abs(Number(location.longitude)) <= 180;
}

function detectImpossibleTravel(events, {
  minimumDistanceKm = 500,
  maximumSpeedKmh = 900,
  maximumGapHours = 24
} = {}) {
  const byUser = new Map();
  for (const event of events) {
    if (event.status !== "SUCCESS" || !event.userId || !validLocation(event.metadata?.location)) continue;
    const list = byUser.get(event.userId) || [];
    list.push(event);
    byUser.set(event.userId, list);
  }

  const detections = [];
  for (const [userId, userEvents] of byUser) {
    userEvents.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    for (let i = 1; i < userEvents.length; i += 1) {
      const previous = userEvents[i - 1];
      const current = userEvents[i];
      const gapHours = (new Date(current.timestamp) - new Date(previous.timestamp)) / 3_600_000;
      if (!(gapHours > 0) || gapHours > maximumGapHours) continue;
      const km = distanceKm(previous.metadata.location, current.metadata.location);
      const speedKmh = km / gapHours;
      if (km < minimumDistanceKm || speedKmh < maximumSpeedKmh) continue;
      detections.push({
        type: "IMPOSSIBLE_TRAVEL",
        severity: "HIGH",
        userId,
        ipAddress: current.ipAddress,
        distanceKm: Math.round(km),
        elapsedMinutes: Math.round(gapHours * 60),
        estimatedSpeedKmh: Math.round(speedKmh),
        fingerprint: `IMPOSSIBLE_TRAVEL:${userId}:${previous.eventId}:${current.eventId}`
      });
    }
  }
  return detections;
}

module.exports = { detectImpossibleTravel, distanceKm };
