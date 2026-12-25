/**
 * How a screen tells the guide what just happened. It is a plain window
 * event, so the screens work exactly the same when no guide is running.
 */
import { TOUR_EVENT, type TourEvent } from "./steps";

export function reportToTour(event: TourEvent): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<TourEvent>(TOUR_EVENT, { detail: event }));
}
