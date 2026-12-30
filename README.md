# ViewAfter

[Open ViewAfter](https://viewafter.deadlymind.com/)

Preview a proposed building from a window. Start with the illustrated neighbourhood, change the height, drag the comparison line and save an **Estimate** PNG. The example is drawn by code. The orange block represents the outline and height you enter. Its grid suggests scale. Brick, glass and plaster give other illustrative finishes.

## Compare proposals

- Add up to six buildings. Finish each outline before switching to another building. The nearest edge distance and combined visible area cover all buildings. Surfaces draw from far to near by nearest edge, so interlocking or overlapping footprints can appear in the wrong order.
- **Sunlight** shows one hourly sample on the 15th of each month in local apparent solar time. Solar noon is 12. Latitude comes from the selected location or manual entry. The example uses a fictional site at 60° south. A simple circular orbit and a 23.44° axial tilt give a seasonal approximation. A ray from eye height is tested against each solid building. The test ignores weather, refraction, existing obstacles, terrain between sites, the frame of the window and its orientation. Brief shadows between samples can be missed.
- **Print comparison** or the browser print command lays out a single sheet with both images, dimensions, assumptions and the hour grid if latitude is known. **Save study** writes a portable `.viewafter` file (48 MiB limit) with the resized photo, map, site location if used and edits. Open it locally with **Open study**. Treat the file as private.

## Two designs

[Classic](https://viewafter.deadlymind.com/?look=classic) opens first. [Try the waterfront design](https://viewafter.deadlymind.com/?look=new) with a light or dark theme. Both views use the same camera solver, saved draft, work files and exports. The illustrated sample keeps the four reference roofs but changes the landscape and foreground trees. Its covered share can differ slightly. A personal photo keeps the same view and mask.

The header switches designs. A cookie remembers a switch to the new design for one year across Loadout apps. Switching back deletes it. A shared link to the new design requests it for the visit. This browser stores the light or dark preference locally. One service worker saves both pages without cookies and recalls the last design offline.

## Run locally

Use Node 22 or newer. Run `node tools/serve.mjs` in this folder, then open [the local app](http://127.0.0.1:4408/). There is no package install or build. Use localhost or HTTPS so the service worker can keep the app available offline.

## Choose a language

Use the globe in the header, guide or sunlight panel to choose among 20 languages. Switching in place keeps the open study, unsaved edits and undo history. The language also applies to the saved estimate label and printed report. The photo, plan orientation and physical comparison slider stay in place when the interface reads right to left.

The page checks an explicit `?lang=ar` or other supported code, then your last choice in `loadout.language`, then the browser languages, with English as the fallback. Once the service worker has saved the language, it and English are available offline.

The release workflow runs `node tools/pages.mjs` to create translated pages and link previews for both designs. `node test/words.mjs` checks translation keys, placeholders, generated pages and metadata. `test/languages.mjs` exercises the packed pages under Caddy in CI, including photo and study exports in Arabic, Japanese, Russian, German and Hindi.

## Use your photo

1. Choose **Use a photo**. Pick a JPEG, PNG or WebP file, or take a photo if your phone offers that option. Use an uncropped, regular-lens photo. Limits are 24 MiB, 50 megapixels, at least 48 pixels on each side and an aspect ratio no wider or taller than 5 to 1. The longest side is reduced to 2,400 pixels.
2. Under **Window**, find a nearby public landmark or enter latitude and longitude. Another option is to use the metre grid with known measurements. North is up. Drag the plan and zoom in. Tap the exact window and set the camera height above ground. Ground floor is 0. Changing the floor uses 3 m per floor plus 1.5 m for the camera. Override that total if you know it.
3. Under **Corners**, match four widely separated corners of existing buildings. Tap each one in both the photo and plan. The plan snaps nearby taps to mapped corners. Choose roof or ground. Check each roof height, especially for sloping roofs. Missing heights, including a common 5 m placeholder, require manual entry. Enter any difference in ground elevation relative to the ground beneath your window.
4. Under **Building**, enter its height and ground offset, trace its outline in order and finish the polygon. Distance is the shortest horizontal distance to an edge. The view percentage measures visible projected area across the full image, after restoring foreground details. It is sampled at 400 pixels across. The comparison line does not affect the measurement or the saved image.
5. Under **Trees**, paint over any foreground objects that should stay visible. Use **View** to compare and export the full result.

For heights, offsets and latitude, use a decimal point or comma without thousands separators. Use Tab to move through controls. On either canvas aim with arrows, hold Shift to go faster and press Enter to mark or paint. In View the photo arrows move the divider. While marking, zoom with + and − or the buttons.

## Accuracy

The camera fit assumes square pixels, centred optics and an exact camera position. A damped least-squares solver estimates yaw, pitch, roll and focal length. It weights each residual using tap error and how far a metre of elevation error projects at that corner. It cannot compensate for a wrong window, lens distortion, panoramas, cropped images or inaccurate map data. Even one metre of position error can matter. The projected shape uses flat faces and a flat top, with one elevation per site. Foreground objects need manual masking. Treat the result as an estimate.

Run `node test/proof.mjs` for the small deterministic proof. Seed 4408 produced **97 of 100 scenes** in which **every** in-frame building corner was within 2% of image width. There were 653 in-frame corners, 45 partially cropped scenes and 44 with the building centre over a quarter-width off centre. Taking each scene's largest Euclidean error, the median was 0.812%, the 90th percentile 1.368% and the worst 2.281%.

An independent ray-basis renderer sets the truth for horizontal fields of view from 50° to 80°, floors 1–10, four image formats, arbitrary bearing, pitch from −10° to 4° and roll within ±5°. Known roofs span 25–175 m, target centres 40–140 m. Four well-separated matches receive independent Gaussian noise of 0.5% of image width on each image axis and 1 m on roof heights. Observed sample deviations were 0.506% and 0.967 m. No camera parameters or target projections are passed into the solver. If no building corner lies in frame, the independent camera picks another target at the same centre distance. Seed 83307 needed one replacement and passed 96 of 100 scenes. Seed 4408 needed none.

The fit checks how well the four pairs agree. It also refits the camera without each pair in turn and warns if the projected corners vary too much. The suggested corner is a place to start checking. The **Estimate** label stays on saved pictures even when no warning appears.

**Check all four taps and heights yourself.** A vertical slip can resemble an error in the roof height. A large mistake can pass silently. In two synthetic towns, all 60 ordinary views were within 32 pixels at 1,600 pixels wide, with no warnings. A 96-pixel horizontal slip triggered 60 warnings and ranked the moved corner first 58 times. A 96-pixel vertical slip triggered 55 warnings. Two missed slips displaced a projected corner by 53.45 and 42.49 pixels. A separate 30-view review with seed 9283014 gave one warning on an ordinary view, 30 horizontal warnings and 27 vertical warnings. The three undetected vertical slips produced errors of 32.66, 13.03 and 43.53 pixels.

A separate axis-aligned reference checked 1,440 ray intersections. Run `node test/town.mjs` and `node test/features.mjs`.

The local Chrome check used generated images and a saved synthetic vector tile. The workflow runs the proof and Playwright checks in Chromium, Firefox and WebKit on every push to next and main. Only main updates the `live` release. Browser checks use saved responses only. The release alone does not host the app.

**Still untested** are a real window photo against a building of known height, real phone camera pickers, live map and geocoder replies, and the effect of real sloping ground or lens distortion. Browser automation does not establish physical accuracy.

## Privacy, data and service limits

The current photo, editing state and service answers stay in this browser in IndexedDB. Images are redrawn before storage. Tabs share one draft. The last edit saves its measurements with its own photo. Clearing the draft prevents an older tab from saving it again. If that tab reports a save failure, export a study file before reloading. The browser may evict local data. Export an image before clearing the draft. Clear data & reset removes the draft and cached responses. Undo restores the previous study during this visit, including the photo. It does not recover service caches. The session history keeps up to ten undo steps in memory. Close or reload the tab to drop this history. No photos are uploaded and there is no tracking.

- A submitted place name goes to [Nominatim](https://operations.osmfoundation.org/policies/nominatim/). Avoid confidential or personal information. No autocomplete. Exact coordinates skip geocoding. Each uncached search uses one request. Results are cached for 30 days and requests are spaced by at least 1.2 seconds on the same device where browser storage and locks are available.
- **The [usage policy](https://operations.osmfoundation.org/policies/nominatim/) limits the entire application to one request per second across all visitors.** A browser cannot coordinate unrelated visitors. A big crowd needs another service. Before wider use, serve a different compatible endpoint in `search.json` or disable name lookup with `{"endpoint":""}`. The configuration is read afresh on each uncached lookup.
- Loading a place sends tile coordinates for the surrounding area to [OpenFreeMap](https://openfreemap.org/). Both services see the usual request information including IP and referring site. Existing plans and the grid work offline. New map areas need a connection. Map data © [OpenMapTiles](https://openmaptiles.org/) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The vector tile decoder is adapted from the author's Down My Street.
- English interface text lives in `src/en.mjs` and translations in `locales`. Test missing words with `?lang=zz`. The classic page uses system fonts. The waterfront design includes [Sora](fonts/sora.OFL.txt) under the SIL Open Font License. The illustrations are drawn in code.
