/**
 * Haversine formula distance calculator (client & server utility)
 * Calculates surface distance between two latitude/longitude points in meters.
 */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const toRad = (angle: number) => (angle * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c * 10) / 10;
}

export interface GeolocationValidationResult {
  isValid: boolean;
  distanceMeters: number;
  maxAllowedMeters: number;
  accuracyMeters?: number;
  isAccuracyAcceptable: boolean;
  reason?: string;
}

export function validateProximity(
  meetingLat: number,
  meetingLon: number,
  userLat: number,
  userLon: number,
  radiusMeters = 50,
  userAccuracy?: number
): GeolocationValidationResult {
  const distance = calculateDistanceMeters(meetingLat, meetingLon, userLat, userLon);
  const maxAccuracyThreshold = 100; // Unreliable if accuracy > 100m
  const isAccuracyAcceptable = userAccuracy ? userAccuracy <= maxAccuracyThreshold : true;

  if (distance > radiusMeters) {
    return {
      isValid: false,
      distanceMeters: distance,
      maxAllowedMeters: radiusMeters,
      accuracyMeters: userAccuracy,
      isAccuracyAcceptable,
      reason: `Outside meeting perimeter (${distance}m away, max allowed ${radiusMeters}m)`,
    };
  }

  if (!isAccuracyAcceptable) {
    return {
      isValid: false,
      distanceMeters: distance,
      maxAllowedMeters: radiusMeters,
      accuracyMeters: userAccuracy,
      isAccuracyAcceptable: false,
      reason: `GPS accuracy too low (${Math.round(userAccuracy!)}m radius) to confirm presence`,
    };
  }

  return {
    isValid: true,
    distanceMeters: distance,
    maxAllowedMeters: radiusMeters,
    accuracyMeters: userAccuracy,
    isAccuracyAcceptable: true,
  };
}
