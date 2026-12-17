import geometry from "./udaipur-boundary.json";

type Position = [lng: number, lat: number];
type Ring = Position[];
type CityGeometry = {type: "Polygon"; coordinates: Ring[]} | {type: "MultiPolygon"; coordinates: Ring[][]};
type Point = {lat: number; lng: number};

const boundary = geometry as CityGeometry;
export const cityPolygons = boundary.type === "Polygon" ? [boundary.coordinates] : boundary.coordinates;
const vertices = cityPolygons.flat(2);
const latitudes = vertices.map(([, lat]) => lat);
const longitudes = vertices.map(([lng]) => lng);
const bounds: [[number, number], [number, number]] = [
  [Math.min(...latitudes), Math.min(...longitudes)],
  [Math.max(...latitudes), Math.max(...longitudes)],
];

export const city = {
  id: "udaipur",
  name: "Udaipur",
  boundary,
  bounds,
  center: [24.5854, 73.7125] as [number, number],
  localities: ["Hiran Magri", "Fateh Sagar", "Lake Pichola", "Surajpole", "Sukhadia Circle", "Bhuwana", "Pratap Nagar", "Ashok Nagar", "Goverdhan Vilas", "University Road"],
  map: {maxZoom: 19, zoomSnap: 0.25, padding: 20, explorerVerticalPadding: 112, outline: "#2563eb", exterior: "#eef1f4"},
};

export const outsideServiceArea = "This location is outside ReportIt's current service area. ReportIt currently supports Udaipur city.";

function ringPosition({lat, lng}: Point, ring: Ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
    const dx = bx - ax, dy = by - ay;
    const magnitude = Math.hypot(dx, dy);
    const cross = (lng - ax) * dy - (lat - ay) * dx;
    if (magnitude && Math.abs(cross) <= magnitude * 1e-12 &&
        lng >= Math.min(ax, bx) && lng <= Math.max(ax, bx) &&
        lat >= Math.min(ay, by) && lat <= Math.max(ay, by)) return "edge";
    if ((ay > lat) !== (by > lat) && lng < ax + dx * (lat - ay) / dy) inside = !inside;
  }
  return inside ? "inside" : "outside";
}

export function inServiceArea(point: Point) {
  const [[south, west], [north, east]] = city.bounds;
  if (!(point.lat >= south && point.lat <= north && point.lng >= west && point.lng <= east)) return false;
  return cityPolygons.some(([outer, ...holes]) => {
    const position = ringPosition(point, outer);
    return position === "edge" || (position === "inside" && !holes.some(ring => ringPosition(point, ring) === "inside"));
  });
}
