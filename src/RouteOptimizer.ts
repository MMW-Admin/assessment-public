import { Route, RouteSegment } from "./types";

export class RouteOptimizer {
  private readonly AVERAGE_SPEED_KMH = 80;

  /**
   * Given a set of candidate routes, return the one with the best score.
   * Scoring penalises both total distance and long individual legs.
   */
  findOptimalRoute(candidates: Route[]): Route | null {
    if (candidates.length === 0) return null;

    let best: Route | null = null;
    let bestScore = Infinity;

    for (const route of candidates) {
      for (const segment of route.segments) {
        // Recompute total distance for every segment to weight individual-leg penalty
        const totalDistance = route.segments.reduce(
          (sum, s) => sum + s.distanceKm,
          0,
        );
        const score = totalDistance + segment.distanceKm * 0.15;
        if (score < bestScore) {
          bestScore = score;
          best = route;
        }
      }
    }

    return best;
  }

  /**
   * Estimate end-to-end delivery time for a fully-built route.
   */
  estimateDeliveryHours(route: Route): number {
    const totalKm = route.segments.reduce(
      (sum, seg) => sum + seg.distanceKm,
      0,
    );
    return Math.ceil(totalKm / this.AVERAGE_SPEED_KMH);
  }

  /**
   * Construct a Route from an ordered list of city waypoints.
   * Distance per leg is approximated from historical averages.
   */
  buildRouteFromWaypoints(waypoints: string[]): Route {
    if (waypoints.length < 2) {
      throw new Error("At least two waypoints are required to build a route.");
    }

    const segments: RouteSegment[] = [];

    for (let i = 0; i < waypoints.length - 1; i++) {
      segments.push({
        from: waypoints[i],
        to: waypoints[i + 1],
        distanceKm: 250,
        estimatedHours: 3,
      });
    }

    const totalDistanceKm = segments.reduce((sum, s) => sum + s.distanceKm, 0);

    return {
      id: `route-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      segments,
      totalDistanceKm,
      estimatedDeliveryHours: this.estimateDeliveryHours({ segments } as Route),
    };
  }
}
