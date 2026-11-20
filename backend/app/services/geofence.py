from math import asin, cos, radians, sin, sqrt


def distance_meters(latitude: float, longitude: float, target_latitude: float, target_longitude: float) -> float:
    earth_radius = 6_371_000
    d_lat = radians(target_latitude - latitude)
    d_lon = radians(target_longitude - longitude)
    a = sin(d_lat / 2) ** 2 + cos(radians(latitude)) * cos(radians(target_latitude)) * sin(d_lon / 2) ** 2
    return 2 * earth_radius * asin(sqrt(a))


def within_geofence(device, latitude: float | None, longitude: float | None) -> bool:
    if device.latitude is None or device.longitude is None or device.geofence_radius_meters is None:
        return True
    if latitude is None or longitude is None:
        return False
    return distance_meters(latitude, longitude, device.latitude, device.longitude) <= device.geofence_radius_meters
