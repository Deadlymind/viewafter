const steps=['View','Window','Corners','Building','Trees']
export const words={
  social:'See a new building from your window before it goes up.',
  steps,title:'ViewAfter · See a proposed building',estimate:'Estimate',north:'N',eyeMark:'W',
  metres:n=>n+' m', sample:'Generated example', yours:'Your photo',
  mismatch:i=>'Low confidence. Check corner '+(i+1)+' first, then the other pairs and heights.',
  clear:'Clear your saved study, maps and searches? You can undo the study reset until you close or reload this page.',
  importConfirm:'Replace your draft with the study in this file?',
  building:n=>'Building '+n,
  material:{model:'Orange model',brick:'Brick',glass:'Glass',plaster:'Plaster'},
  sampleDate:(month,hour)=>month+' at '+hour,
  noShade:'No blocked samples',
  reportTitle:'ViewAfter estimate',
  cameraLine:(eye,floor)=>'Camera at '+eye+' m above ground on floor '+floor+'.',
  siteLine:(n,h,g,finish)=>'Building '+n+' · '+finish+' · '+h+' m high · ground '+g+' m',
  assumptions:'Assumes an uncropped photo, an exact camera position, flat roofs and one ground height per building. Facades are illustrative. Distance is to the nearest edge. Area is the combined share of the whole photo after masking.',
  emptyReport:'Finish the plan to compare both pictures.',
  sunAssumption:lat=>'Latitude '+lat+'°. Solar hours on the 15th. Only proposed buildings count. × blocked, ○ unblocked, – night.',
  replace:'Start a new study with this photo? This replaces your current draft.',
  replaceMap:'Replace the current plan? Your window, corner matches and building outlines will be cleared.',
  grid:'Metre grid', plan:'Site plan', example:'Generated plan', found:'Choose a place below',
  issue:{
    badStudy:'Choose a complete ViewAfter study up to 48 MB. Your current work is unchanged.',
    tooBig:'The study is too large to save. Save an image instead.',
    opened:'Study opened.',
    more:'Finish this outline before adding or switching buildings.',
    empty:'Type a nearby landmark and city, or latitude and longitude.',
    disabled:'Place search is off. Enter coordinates instead.',
    bounds:'Use latitude from −85 to 85 and longitude from −180 to 180.',
    network:'Could not load this place. Check the connection or use the metre grid.',
    noMap:'No streets or buildings here. Try a closer landmark or use the grid.',
    noResult:'No results. Try a public landmark and city or use coordinates.',
    invalid:'Choose a JPEG, PNG or WebP photo at least 48 pixels on each side.',
    size:'Use a photo up to 24 MB and 50 megapixels, without a wide panorama.',
    badFit:'The marks do not agree. Check that each pair shows the same corner and height.',
    weakFit:'Low confidence. Check the heights and try wider spacing.',
    spread:'Spread the four taps across the photo, from left to right.',
    needWindow:'Mark your window on the plan.',
    needCorners:'Match four corners to set the camera.',
    needOutline:'Draw and finish the building outline.',
    behind:'Part of the outline is behind the camera. Check your window and plan.',
    outside:'The building is outside the picture or fully covered.',
    rough:'Zoom in and tap your exact window. Even a metre matters.',
    shape:'Draw at least three different corners around the edge, without crossing sides.',
    saved:'This browser could not keep your changes. Save the image before closing.',
    recovered:'The saved study was incomplete. Review the remaining marks and add any missing corners.',
    restore:'The saved photo could not be opened. Showing the example instead.',
    clearFailed:'This browser could not clear all saved data.',
    offline:'This browser could not prepare the app for offline use.',
    complete:'Plan loaded. Tap the precise location of your window.',
    drawing:'This outline is finished. Undo a point or clear it to draw a new one.',
    full:'You have 100 points. Finish the outline or undo a point.',
    fill:'Fill in the highlighted value within its limits.',
    matches:'This corner needs a plan mark, a photo tap and a known height for a roof.',
    wait:'Loading the plan…', search:'Looking for that place…', loading:'Reading the photo…'
  },
  ready:'Saved on this device', unknown:'Enter a measured roof height.',
  ground:'Ground level selected. Only the terrain offset applies.',
  height:h=>'Map estimate '+h+' m. Correct it if you know the height.',
  camera:f=>'Lens width '+Math.round(2*Math.atan(.5/f)*180/Math.PI)+'°',
  fraction:q=>q>0 && q<.05?'<0.1%':q.toFixed(1)+'%',
  marker:i=>'Corner '+(i+1), matched:i=>i+' of 4 matched',
  results:(d,p)=>d+' m away · '+p+' of view',
  next:i=>['','Match corners','Draw building','Show estimate','Show estimate'][i],
  reset:'Use example', cornerNext:'Next corner', areYouSure:'Clear the entire building outline?',
  notFound:'This page is missing.', return:'Open ViewAfter',
  meterTip:(x,y)=>x.toFixed(1)+' m E · '+y.toFixed(1)+' m N'
}

const icon=(d)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
const stepIcons=['M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 0 9 12A3 3 0 1 0 15 12','M3 3H21V21H3ZM12 3V21M3 12H21','M8 3H3V8M16 3H21V8M21 16V21H16M8 21H3V16M9 12H15M12 9V15','M3 21V8L14 3L21 7V21ZM14 3V21M7 10V12M7 15V17M10 9V11M10 14V16','M7 19H2L6 13H4L10 3L16 13H14L18 19H7ZM10 19V22M18 9L22 15H20L23 19H21']
const number=(id,label,min,max,step='any')=>'<label>'+label+'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" required inputmode="decimal"></label>'
const zoom=id=>'<div class="zoom"><button aria-label="Zoom in" id="'+id+'In">+</button><button aria-label="Zoom out" id="'+id+'Out">−</button><button aria-label="Fit to frame" id="'+id+'Fit">'+icon(stepIcons[2])+'</button></div>'
export const markup=`
<a class="skip" href="#tool">Skip to the view</a>
<header>
  <h1><img width="40" height="40" alt="" src="icon.svg">ViewAfter</h1>
  <button id="help">Guide</button>
  <button id="pick" class="dark">${icon('M3 5H9L11 3H15L17 5H22V21H3ZM17 13A5 5 0 1 0 7 13A5 5 0 1 0 17 13')}Use a photo</button>
  <input type="file" id="file" hidden accept="image/*">
</header>
<main id="tool">
  <div class="title"><h2>See the building from your window</h2><span id="sample">Generated example</span></div>
  <nav aria-label="Edit study">${steps.map((s,i)=>'<button data-step="'+i+'">'+icon(stepIcons[i])+s+'</button>').join('')}</nav>
  <button id="recover" hidden>Undo last change</button>
  <p role="status" id="status"></p>
  <p role="alert" id="draftWarning"></p>
  <div class="workspace">
    <section class="visual">
      <div class="frame">
        <div class="art" id="art" style="--ratio:1.5;aspect-ratio:1.5"><img alt="" id="preview" src="./preview.webp" width="1080" height="720">
          <canvas id="photo" tabindex="0" aria-label="Window photo. Use arrow keys to compare. When editing, use arrows then Enter to mark."></canvas>
          <div id="divider" style="left:35%"><b>${icon('M9 7L4 12L9 17M15 7L20 12L15 17')}</b></div>
          <div class="tag" id="estimate">Estimate</div>
          <div class="tag" id="heightLabel"></div>
          <div id="photoZoom" hidden>${zoom('photo')}</div>
        </div>
      </div>
      <div id="wipe"><button id="after">After</button><input type="range" value="35" id="compare" aria-label="Compare after and before" min="0" max="100"><button id="before">Before</button></div>
      <div id="reading" aria-live="polite"><strong id="metrics"></strong><button id="save">${icon('M12 2V16M6 10L12 16L18 10M3 16V21H21V16')}Save image</button></div>
      <p role="alert" id="warning"></p>
      <div class="actions"><button id="sun">Sunlight</button><button id="print">Print comparison</button></div>
    </section>
    <aside>
      <section id="panel">
        <div data-panel="0">
          <h3>Building height</h3>
          <div class="height"><input type="range" value="34" id="rise" min="1" max="100" step="0.5" aria-label="Height in metres"><label><input type="number" value="34" id="height" aria-label="Building height in metres" min="0.1" max="1000" step="any" required inputmode="decimal"> m</label></div>
          <button hidden id="complete" class="dark"></button>
        </div>
        <div hidden data-panel="1">
          <h3>Find your window</h3>
          <form id="search">
            <label for="query">Nearby landmark or coordinates</label>
            <div class="row"><input id="query" placeholder="Town hall, city" maxlength="160" autocomplete="off"><button class="dark" id="find">Find</button></div>
          </form>
          <div id="places"></div>
          <p>Find sends names to <a href="https://operations.osmfoundation.org/policies/nominatim/">Nominatim</a> (© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>). Avoid personal details. Coordinates skip search. Loading a plan asks OpenFreeMap for area tiles.</p>
          <button id="grid">Use a blank metre grid</button>
          <div class="fields">${number('floor','Floor',0,200,1)}${number('eye','Eye height (m)',.1,1000)}</div>
          <p>Ground is 0. Allow 3 m per floor plus 1.5 m for the camera. Adjust the total above ground.</p>
        </div>
        <div hidden data-panel="2">
          <h3>Match four corners</h3>
          <div class="row" id="numbers">${[1,2,3,4].map((n,i)=>'<button data-index="'+i+'">'+n+'</button>').join('')}</div>
          <p id="progress"></p>
          <p>Tap one corner in the photo and on the plan. Pick roofs or feet of buildings spread across the picture.</p>
          <div class="row"><button id="roof">Roof</button><button id="ground">Ground</button></div>
          <div class="fields">${number('known','Roof height (m)',.1,1000)}${number('offset','Ground ± m',-500,500)}</div>
          <p id="source"></p>
          <button id="remove">Clear this pair</button>
        </div>
        <div hidden data-panel="3">
          <h3>New building</h3>
          <p>Tap around the planned footprint in order. Finish with at least three corners.</p>
          <div class="fields">${number('tall','Height (m)',.1,1000)}${number('grade','Ground ± m',-500,500)}</div>
          <p>Use + for higher ground than under your window, − for lower.</p>
          <div class="row"><button id="undo">Undo point</button><button id="clear">Clear outline</button></div>
          <button id="finish">Finish outline</button>
        </div>
        <div hidden data-panel="4">
          <h3>Bring trees back</h3>
          <p>Brush over the building where a tree or another object stands closer. The original photo shows through.</p>
          <label>Brush width<input type="range" id="brush" min="0.4" max="14" step=".2"></label>
          <div class="row"><button id="undoBrush">Undo stroke</button><button id="clearBrush">Clear strokes</button></div>
        </div>
      </section>
      <section id="buildings">
        <div class="choices">
          <label id="chooseSite">Building<select id="site"></select></label>
          <label>Finish<select id="finishType"><option value="model">Orange model</option><option value="brick">Brick</option><option value="glass">Glass</option><option value="plaster">Plaster</option></select></label>
        </div>
        <div class="row"><button id="addSite">Add building</button><button id="deleteSite" hidden>Remove building</button></div>
      </section>
      <section class="plan">
        <div class="row"><h3 id="planLabel"></h3><button id="editPlan">Edit outline ${icon('M4 12H20M14 6L20 12L14 18')}</button></div>
        <p id="instruction"></p>
        <div class="mapbox">
          <canvas id="map" tabindex="0" aria-label="North-up plan in metres. Drag to pan. Arrow keys to aim, Shift for larger steps and Enter to place."></canvas>
          ${zoom('map')}
        </div>
        <div class="caption"><span id="coords"></span><span hidden id="credit"><a href="https://openfreemap.org/">OpenFreeMap</a> © <a href="https://openmaptiles.org/">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span></div>
      </section>
      <button hidden id="next" class="dark"></button>
    </aside>
  </div>
  <div class="portable">
    <div class="actions"><button id="export">Save study</button><button id="open">Open study</button><input hidden id="project" type="file" accept=".viewafter"></div>
    <p>The file includes your photo, place and edits. Share it with care.</p>
  </div>
</main>
<dialog id="sunlight">
  <form method="dialog"><button>Close</button></form>
  <h2>Sunlight at the window</h2>
  <p>Each dot samples one hour on the 15th of the month. Solar noon is 12, which can differ from clock time. Only the proposed buildings count. Trees, current buildings and clouds may already block the sun.</p>
  <label>Latitude in degrees, south negative<input type="number" step="any" min="-90" max="90" inputmode="decimal" id="latitude"></label>
  <p id="demoLatitude">The generated example uses a fictional site at 60° south.</p>
  <p id="missingLatitude">Enter a latitude between −90 and 90 to see the estimate.</p>
  <div id="chart">
    <p class="legend"><span class="blocked">Blocked</span><span class="clear">Unblocked</span><span class="night">Night</span></p>
    <div id="hours" aria-hidden="true" dir="ltr"></div>
    <h3>Blocked hours in solar time</h3>
    <p id="shadeTimes" aria-live="polite"></p>
  </div>
</dialog>
<section id="sheet"></section>
<footer><span>Photos stay on this device.</span><button id="privacy">Privacy</button><button id="erase">Clear data &amp; reset</button><a href="https://github.com/Deadlymind/viewafter">GitHub</a><a href="https://deadlymind.com/en/loadout">Loadout ↗</a></footer>
<dialog id="guide">
  <form method="dialog"><button>Close</button></form>
  <h2>How it works</h2>
  <ol>
    <li>Choose a photo or use your phone’s camera in the file picker. Use a regular lens and an uncropped image. The example is a computer drawing.</li>
    <li>Find a public landmark nearby, enter latitude, longitude or use a measured grid. Drag the plan and zoom right in. Tap the window precisely. A single metre can shift the estimate.</li>
    <li>Match four corners, left to right. A tap near a mapped corner snaps to it. Verify every roof height. Enter ground offsets from ground beneath the window, in metres.</li>
    <li>Trace the proposed building. The distance is to the nearest edge. Coverage is its visible share of the full photo after brush strokes, independent of the comparison slider.</li>
    <li>Choose a finish or add up to six buildings. Use Sunlight to see which hours they could shade.</li>
    <li>Paint back trees. Drag the divider right for before or left for after. Save image stores the full after view.</li>
  </ol>
  <p>On either canvas, aim with the arrows. Hold Shift for larger steps. Press Enter to tap or paint. Use + and − to zoom while marking. Drag to pan. The plan points north.</p>
  <p>This is a visual estimate. Maps may be incomplete, terrain uneven and lenses distorted. The orange grid shows scale, not actual floors or windows.</p>
  <h3 id="privateNote" tabindex="-1">Privacy</h3>
  <p>The current photo, edits and map responses stay in this browser until cleared or evicted. A search sends the typed name to Nominatim. Selecting a result or finding coordinates requests area tiles from OpenFreeMap. Both see your IP address. No photo goes to either service. No analytics. Reset clears stored work and searches. Undo keeps a copy of the study in memory until you reload or leave.</p>
  <p>Search data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. <a href="https://operations.osmfoundation.org/policies/nominatim/">Nominatim usage policy</a></p>
</dialog>`
