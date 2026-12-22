# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unauthorized Room Reads & Unconstrained Guest/Seq Fields | `firestore.rules` | 67, 113, 130 | Any signed-in user who guessed a 6-character code could read active (`playing`) or finished Co-op rooms, `guestUid` lacked UID regex enforcement when non-null, and initial room creation did not require `seq == 0`. | Medium | Fixed | Restricted `get` access to open `lobby` rooms or actual room participants (`hostUid` / `guestUid`), added UID character/length validation on non-null `guestUid`, enforced `seq == 0` on room creation, and redeployed rules. |
| Raw Error Metadata Exposure in Co-op UI Banner | `src/App.tsx` | 86 | Structured Firestore error JSON strings (including user ID and email metadata logged for diagnostics) were displayed directly inside the Co-op modal error alert. | Medium | Fixed | Added `formatCoopError` in `src/App.tsx` to map JSON error payloads into clean user-facing messages before rendering in the DOM. |
| Co-op Host Sync Overwriting Guest Progress | `src/game/coopService.ts`, `src/game/engine.ts` | 257, 738 | Periodic Host heartbeats used unconditional `updateDoc` and sent stale `customers` and `streak` snapshots, overwriting concurrent Guest serves or live streaks. | Medium | Fixed | Upgraded `hostPushRoomSync` to a `runTransaction` merge that preserves concurrent Guest order serves/happy exits and replaces full `streak` overwrites with an explicit `streakReset` signal only on customer misses. |
| Double Coin Reward & Hardcoded Stars on Co-op Completion | `src/game/engine.ts`, `src/App.tsx` | 599, 237 | Host credited `coinsEarned` locally when the timer hit `0` and again when `onSnapshot` observed `status === 'finished'`, while Campaign Co-op always awarded `3` stars and left stale finished room state after returning to the Title/Shop screens. | High | Fixed | Made the Firestore `'finished'` transition the single authoritative reward/summary path, calculated actual Campaign stars and day unlocks from `room.score`, disabled `Restart Shift` during Co-op pauses, and cleared room state on Summary/Shop exit. |
| Co-op Room Difficulty Mismatch & Premature Start | `src/game/engine.ts`, `src/App.tsx` | 334, 483 | Co-op engine simulation used the local solo `save.difficulty` instead of the room's chosen difficulty and flipped `isPlaying` active before Firestore confirmed shift start. | Medium | Fixed | Wired `room.difficulty` through `CoopEngineHooks` and the top HUD, and added `buildInitialCoopShiftSeed` so simulation only begins after room transition succeeds. |
| VIP Leave Teleport & Background Audio Queueing | `src/game/canvasRenderer.ts`, `src/game/audio.ts`, `src/components/FoodIcons.tsx` | 489, 102, 16 | Mochi VIP's `-1.6s` linger timer produced a negative slide offset and invalid canvas alpha, background browser tabs queued music-box notes indefinitely, and shared tray cup SVGs shared colliding `clipPath` IDs. | Low | Fixed | Clamped `leaveProgress = Math.max(0, customer.leaveTimer)` in `canvasRenderer.ts`, skipped music note scheduling while `document.hidden` is true, wired smooth pour filter frequency sweeps, and scoped SVG `clipPath` IDs with React `useId()`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Dependency Security | `package.json`, `bun.lock` | `bun audit` completed with 0 known vulnerabilities across all 352 packages. |
| Default-Deny & List Scraping Prevention | `firestore.rules` | Top-level wildcard denies all unconfigured paths; `allow list: if false` blocks enumerating Co-op room codes. |
| Atomic Co-op Transactions | `src/game/coopHelpers.ts`, `src/game/coopService.ts` | Serving customers and claiming shared tray items execute inside Firestore `runTransaction` blocks to prevent double-serves and coin duplication. |
| Offline Save Sanitization | `src/game/storage.ts` | `sanitizeSave` validates types, clamps numeric bounds (`dayStars` 0–3, `highestUnlockedDay` 1–15), and falls back safely on malformed `localStorage` JSON. |
| XSS & HTML Safety | `src/` | Zero instances of `dangerouslySetInnerHTML`, `innerHTML`, or `eval`; React JSX handles output encoding across all menus, toasts, and error banners. |

## PoC Verification

### Unauthorized Access to Active/Finished Co-op Rooms
#### Summary
| Field | Value |
|---|---|
| Issue Type | Overly Broad Document Read Access |
| Impact | Medium |
| Affected File | `firestore.rules:113` |
| Test Scenario | A signed-in non-participant user `uid_outsider` issues `getDoc(doc(db, 'coopRooms', 'ABC123'))` while room `ABC123` is in `playing` or `finished` status with `hostUid = 'uid_host'` and `guestUid = 'uid_guest'`. |

#### How It Was Fixed
Updated `allow get` on `/coopRooms/{roomCode}` to permit reads only when the document does not yet exist (`resource == null`), is an open `'lobby'` waiting for a partner, or `request.auth.uid` matches `hostUid` or `guestUid`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `uid_outsider` calls `get` on `/coopRooms/ABC123` where `resource.data.status == 'playing'`. | Enters `allow get` rule at `firestore.rules:113` |
| 2 | `resource == null` is `false`; `existing().status == 'lobby'` is `false`. | Evaluates participant checks |
| 3 | `existing().hostUid == request.auth.uid` and `existing().guestUid == request.auth.uid` both return `false`. | **Access Denied** (`PERMISSION_DENIED`) |

#### Conclusion
**Fix Verified** - Non-participants can only inspect open lobbies or non-existent codes during room creation/joining and cannot read active or finished game rooms.

---

### Raw Auth Metadata in Co-op Error Alerts
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Diagnostic Payload Rendered in UI |
| Impact | Medium |
| Affected File | `src/App.tsx:86` |
| Test Scenario | A rejected Firestore write triggers `handleFirestoreError`, which throws `JSON.stringify({ error: "Missing or insufficient permissions.", authInfo: { userId: "u123", email: "chef@example.com" }, ... })`, reaching the `catch` handler in `App.tsx`. |

#### How It Was Fixed
Added `formatCoopError` in `src/App.tsx` to parse structured JSON error strings and map permission or generic error payloads into concise user-friendly messages before setting `coopError`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Rejected Firestore mutation throws JSON-serialized `FirestoreErrorInfo` to `catch (e)` in `App.tsx`. | Caught by Co-op UI handler |
| 2 | `formatCoopError(e, ...)` detects leading `{`, parses `parsed.error`, and discards `authInfo` (UID/email). | Returns `'Permission denied for this Co-op action...'` |
| 3 | `setCoopError(...)` renders the sanitized string inside `CoopModal.tsx`. | **Handled Safely** (no UID/email rendered) |

#### Conclusion
**Fix Verified** - Diagnostic context stays confined to console logs while users see clean, non-sensitive error messages.
