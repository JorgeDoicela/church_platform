/**
 * Centralized frontend feature flags for optional media/study capabilities.
 * Backend schema, API contracts, and domain logic remain fully intact so each
 * capability can be enabled at any time by flipping its flag to `true`.
 */
export const MEDIA_FEATURE_FLAGS = {
  /** Study notes, key quote, and PDF study guide in /sermones/:slug and sermon admin editor. */
  enableSermonStudyNotes: false,
  /** Notes, chapter timestamps, and CTA buttons in /envivo and broadcast admin editor. */
  enableBroadcastNotesAndChapters: false,
  /** Separate past-broadcasts archive grid below the hero in /envivo (redundant while /sermones holds all past streams). */
  enableBroadcastArchiveGrid: false,
  /** Live prayer request form in /envivo and Prayer Requests inbox/toggle in /admin/broadcasting. */
  enableLivePrayerRequests: false
} as const;
