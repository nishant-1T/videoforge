// Root "/" route: authenticated users → dashboard, unauthenticated → marketing landing page
// The (marketing)/page.tsx handles the landing at "/" via route group with no path segment
// This file is intentionally a pass-through to avoid conflict with the route group.
export { default } from "./(marketing)/page";
