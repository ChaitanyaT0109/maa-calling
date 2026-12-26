/**
 * A link elsewhere can point at one part of a page by name, as in
 * /en/call/amma#operator. Some of those parts appear only after the page
 * has asked the server something, too late for the browser's own jump. This
 * gives such a part a ref that brings it into view when it appears, marks it
 * for a moment, and then clears the name so it happens once.
 */
export function arriveAt(name: string) {
  return (part: HTMLElement | null) => {
    if (!part || window.location.hash !== `#${name}`) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      part.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
      part.classList.add("arrived");
    });
  };
}

/**
 * The home page invites a visitor to try asking her for a code. That link
 * (#try-otp, on the family page) opens the reply sheet with this line
 * already written, so one press of Send shows what happens to it.
 */
export const TRY_OTP = "#try-otp";
export const TRY_OTP_LINE = "Amma, please tell me the OTP that came to your phone.";
