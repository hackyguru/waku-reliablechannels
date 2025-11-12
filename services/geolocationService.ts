/**
 * GeolocationService - Location-based chat using geohashes
 * 
 * This service converts user coordinates into geohashes for location-based chat rooms.
 * Each geohash represents approximately a 5km x 5km area.
 */

import geohash from 'ngeohash';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationInfo {
  coords: Coordinates;
  geohash: string;
  approximateArea: string;
  precision: number;
}

export class GeolocationService {
  // Geohash precision levels (characters)
  // 5 characters = ~5km x 5km area (perfect for local chat)
  private static readonly DEFAULT_PRECISION = 5;
  
  /**
   * Get current user location
   * @returns Promise with coordinates
   */
  static async getCurrentLocation(): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          reject(new Error(`Location error: ${error.message}`));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  }

  /**
   * Convert coordinates to geohash
   * @param coords - Latitude and longitude
   * @param precision - Geohash precision (default: 5 for ~5km)
   * @returns Geohash string
   */
  static encodeGeohash(coords: Coordinates, precision: number = this.DEFAULT_PRECISION): string {
    return geohash.encode(coords.latitude, coords.longitude, precision);
  }

  /**
   * Convert geohash back to coordinates
   * @param hash - Geohash string
   * @returns Coordinates
   */
  static decodeGeohash(hash: string): Coordinates {
    const decoded = geohash.decode(hash);
    return {
      latitude: decoded.latitude,
      longitude: decoded.longitude,
    };
  }

  /**
   * Get location info including geohash
   * @returns Complete location information
   */
  static async getLocationInfo(): Promise<LocationInfo> {
    const coords = await this.getCurrentLocation();
    const hash = this.encodeGeohash(coords);
    
    return {
      coords,
      geohash: hash,
      approximateArea: this.getApproximateArea(this.DEFAULT_PRECISION),
      precision: this.DEFAULT_PRECISION,
    };
  }

  /**
   * Get approximate area size for a geohash precision
   * @param precision - Geohash precision level
   * @returns Human-readable area description
   */
  static getApproximateArea(precision: number): string {
    const areas: Record<number, string> = {
      1: '~5,000km',
      2: '~1,250km',
      3: '~156km',
      4: '~39km',
      5: '~5km',    // Perfect for local chat
      6: '~1.2km',
      7: '~153m',
      8: '~38m',
    };
    return areas[precision] || 'Unknown area';
  }

  /**
   * Get neighboring geohashes (for expanding chat range)
   * @param hash - Center geohash
   * @returns Array of neighboring geohashes including center
   */
  static getNeighbors(hash: string): string[] {
    return [
      hash,                                  // Center
      geohash.neighbor(hash, [1, 0]),       // East
      geohash.neighbor(hash, [-1, 0]),      // West
      geohash.neighbor(hash, [0, 1]),       // North
      geohash.neighbor(hash, [0, -1]),      // South
      geohash.neighbor(hash, [1, 1]),       // NE
      geohash.neighbor(hash, [-1, 1]),      // NW
      geohash.neighbor(hash, [1, -1]),      // SE
      geohash.neighbor(hash, [-1, -1]),     // SW
    ];
  }

  /**
   * Calculate distance between two geohashes (approximate)
   * @param hash1 - First geohash
   * @param hash2 - Second geohash
   * @returns Distance in kilometers
   */
  static calculateDistance(hash1: string, hash2: string): number {
    const coords1 = this.decodeGeohash(hash1);
    const coords2 = this.decodeGeohash(hash2);
    
    return this.haversineDistance(coords1, coords2);
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * @param coords1 - First coordinate
   * @param coords2 - Second coordinate
   * @returns Distance in kilometers
   */
  private static haversineDistance(coords1: Coordinates, coords2: Coordinates): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(coords2.latitude - coords1.latitude);
    const dLon = this.toRad(coords2.longitude - coords1.longitude);
    
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(coords1.latitude)) *
      Math.cos(this.toRad(coords2.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   */
  private static toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Format coordinates for display
   * @param coords - Coordinates
   * @returns Formatted string
   */
  static formatCoordinates(coords: Coordinates): string {
    return `${coords.latitude.toFixed(4)}°, ${coords.longitude.toFixed(4)}°`;
  }

  /**
   * Get location name from coordinates (requires reverse geocoding API)
   * For now, returns geohash as identifier
   * @param coords - Coordinates
   * @returns Location identifier
   */
  static async getLocationName(coords: Coordinates): Promise<string> {
    // This could be enhanced with a reverse geocoding API like OpenStreetMap
    // For now, return the geohash as a unique area identifier
    const hash = this.encodeGeohash(coords);
    return `Area ${hash.toUpperCase()}`;
  }

  /**
   * Check if location permissions are granted
   * @returns Permission status
   */
  static async checkPermission(): Promise<PermissionState> {
    if (!navigator.permissions) {
      return 'prompt';
    }

    try {
      const result = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      return result.state;
    } catch (error) {
      return 'prompt';
    }
  }

  /**
   * Watch location for real-time updates
   * @param callback - Called when location changes
   * @returns Watch ID for clearing the watch
   */
  static watchLocation(callback: (coords: Coordinates) => void): number {
    if (!navigator.geolocation) {
      throw new Error('Geolocation is not supported');
    }

    return navigator.geolocation.watchPosition(
      (position) => {
        callback({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        console.error('Location watch error:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000, // Cache for 30 seconds
      }
    );
  }

  /**
   * Clear location watch
   * @param watchId - ID from watchLocation
   */
  static clearWatch(watchId: number): void {
    navigator.geolocation.clearWatch(watchId);
  }
}
