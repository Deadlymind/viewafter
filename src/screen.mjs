const icon=(d)=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
const stepIcons=['M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 0 9 12A3 3 0 1 0 15 12','M3 3H21V21H3ZM12 3V21M3 12H21','M8 3H3V8M16 3H21V8M21 16V21H16M8 21H3V16M9 12H15M12 9V15','M3 21V8L14 3L21 7V21ZM14 3V21M7 10V12M7 15V17M10 9V11M10 14V16','M7 19H2L6 13H4L10 3L16 13H14L18 19H7ZM10 19V22M18 9L22 15H20L23 19H21']
const number=(id,label,min,max,step='any')=>'<label>'+label+'<input id="'+id+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" required inputmode="decimal"></label>'
export function render(w,modern=false){
  const {steps}=w
  const actions=`  <button id="help">${w.guide}</button>
  <button id="pick" class="dark">${icon('M3 5H9L11 3H15L17 5H22V21H3ZM17 13A5 5 0 1 0 7 13A5 5 0 1 0 17 13')}${w.pick}</button>`
  const chooser=`<label class="language">${icon('M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12H21M12 3C6 8 6 16 12 21C18 16 18 8 12 3Z')}<select data-choose aria-label="${w.language}"></select></label>`
  const theme=`<button data-theme-toggle aria-label="${w.nightMode}">${icon('M20 13A8 8 0 0 1 10 4a8.5 8.5 0 1 0 10 9Z')}${icon('M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5')}</button>`
  const zoom=id=>'<div class="zoom"><button aria-label="'+w.zoomIn+'" id="'+id+'In">+</button><button aria-label="'+w.zoomOut+'" id="'+id+'Out">−</button><button aria-label="'+w.fitFrame+'" id="'+id+'Fit">'+icon(stepIcons[2])+'</button></div>'
  return `
<a class="skip" href="#tool">${w.skip}</a>
<header>
  <h1><img width="40" height="40" alt="" src="icon.svg">${w.name}</h1>
${modern?'':actions}
  <a data-switch href="/?look=${modern?'classic':'new-kept'}" aria-label="${modern?w.classicDesign:w.newDesign}">
    ${icon('M4 3H19V21H4ZM11.5 3V21M15 7H16M15 11H16M15 15H16')}
    <span>${modern?w.classicDesign:w.newDesign}</span>
  </a>
  <label class="language">${icon('M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12H21M12 3C6 8 6 16 12 21C18 16 18 8 12 3Z')}<select data-language aria-label="${w.language}"></select></label>
${modern?theme:''}
  <input type="file" id="file" hidden accept="image/*">
</header>
<main id="tool">
  <div class="title"><h2>${modern?w.headline:w.titleLine}</h2>${modern?`<p>${w.intro}</p><div class="actions">${actions}</div>`:''}<span id="sample">${w.sample}</span></div>
  <nav aria-label="${w.editStudy}">${steps.map((s,i)=>'<button data-step="'+i+'">'+icon(stepIcons[i])+s+'</button>').join('')}</nav>
  <button id="recover" hidden>${w.recover}</button>
  <p role="status" id="status"></p>
  <p role="alert" id="draftWarning"></p>
  <div class="workspace">
    <section class="visual">
      <div class="frame">
        <div class="art" id="art" style="--ratio:1.5;aspect-ratio:1.5"><img alt="${w.previewAlt}" id="preview" src="./${modern?'new-preview':'preview'}.webp" width="1080" height="720">
          <canvas id="photo" tabindex="0" aria-label="${w.photoLabel}"></canvas>
          <div id="divider" style="left:35%"><b>${icon('M9 7L4 12L9 17M15 7L20 12L15 17')}</b></div>
          <div class="tag" id="estimate">${w.estimate}</div>
          <div class="tag" id="heightLabel"></div>
          <div id="photoZoom" hidden>${zoom('photo')}</div>
        </div>
      </div>
      <div id="wipe" dir="ltr"><button id="after">${w.after}</button><input type="range" value="35" id="compare" aria-label="${w.compare}" min="0" max="100"><button id="before">${w.before}</button></div>
      <div id="reading" aria-live="polite"><strong id="metrics"></strong><button id="save">${icon('M12 2V16M6 10L12 16L18 10M3 16V21H21V16')}${w.saveImage}</button></div>
      <p role="alert" id="warning"></p>
      <div class="actions"><button id="sun">${w.sunlight}</button><button id="print">${w.print}</button></div>
    </section>
    <aside>
      <section id="panel">
        <div data-panel="0">
          <h3>${w.heightTitle}</h3>
          <div class="height"><input type="range" value="34" id="rise" min="1" max="100" step="0.5" aria-label="${w.riseLabel}"><label><input type="number" value="34" id="height" aria-label="${w.heightLabel}" min="0.1" max="1000" step="any" required inputmode="decimal"> ${w.unit}</label></div>
          <button hidden id="complete" class="dark"></button>
        </div>
        <div hidden data-panel="1">
          <h3>${w.window}</h3>
          <form id="search">
            <label for="query">${w.query}</label>
            <div class="row"><input id="query" dir="auto" placeholder="${w.placeholder}" maxlength="160" autocomplete="off"><button class="dark" id="find">${w.find}</button></div>
          </form>
          <div id="places"></div>
          <p>${w.searchNotice}</p><p><a href="https://operations.osmfoundation.org/policies/nominatim/">${w.nominatim}</a> (© <a href="https://www.openstreetmap.org/copyright">${w.contributors}</a>)</p>
          <button id="grid">${w.blankGrid}</button>
          <div class="fields">${number('floor',w.floorLabel,0,200,1)}${number('eye',w.eyeLabel,.1,1000)}</div>
          <p>${w.floorHint}</p>
        </div>
        <div hidden data-panel="2">
          <h3>${w.matchTitle}</h3>
          <div class="row" id="numbers">${[1,2,3,4].map((n,i)=>'<button data-index="'+i+'">'+w.numeric(n)+'</button>').join('')}</div>
          <p id="progress"></p>
          <p>${w.matchHelp}</p>
          <div class="row"><button id="roof">${w.roof}</button><button id="ground">${w.groundMark}</button></div>
          <div class="fields">${number('known',w.knownLabel,.1,1000)}${number('offset',w.offsetLabel,-500,500)}</div>
          <p id="source"></p>
          <button id="remove">${w.clearPair}</button>
        </div>
        <div hidden data-panel="3">
          <h3>${w.newBuilding}</h3>
          <p>${w.outlineHelp}</p>
          <div class="fields">${number('tall',w.tallLabel,.1,1000)}${number('grade',w.offsetLabel,-500,500)}</div>
          <p>${w.degreeHelp}</p>
          <div class="row"><button id="undo">${w.undoPoint}</button><button id="clear">${w.clearOutline}</button></div>
          <button id="finish">${w.finishOutline}</button>
        </div>
        <div hidden data-panel="4">
          <h3>${w.treeTitle}</h3>
          <p>${w.treeHelp}</p>
          <label>${w.brush}<input type="range" id="brush" min="0.4" max="14" step=".2"></label>
          <div class="row"><button id="undoBrush">${w.undoStroke}</button><button id="clearBrush">${w.clearStrokes}</button></div>
        </div>
      </section>
      <section id="buildings">
        <div class="choices">
          <label hidden id="chooseSite">${w.pickSite}<select id="site"></select></label>
          <label>${w.finish}<select id="finishType"><option value="model">${w.material.model}</option><option value="brick">${w.material.brick}</option><option value="glass">${w.material.glass}</option><option value="plaster">${w.material.plaster}</option></select></label>
        </div>
        <div class="row"><button id="addSite">${w.addSite}</button><button id="deleteSite" hidden>${w.deleteSite}</button></div>
      </section>
      <section class="plan">
        <div class="row"><h3 id="planLabel"></h3><button id="editPlan">${w.editPlan} ${icon('M4 12H20M14 6L20 12L14 18')}</button></div>
        <p id="instruction"></p>
        <div class="mapbox">
          <canvas id="map" tabindex="0" aria-label="${w.mapLabel}"></canvas>
          ${zoom('map')}
        </div>
        <div class="caption"><span id="coords"></span><span hidden id="credit"><a href="https://openfreemap.org/">${w.openFreeMap}</a> © <a href="https://openmaptiles.org/">${w.openMapTiles}</a> © <a href="https://www.openstreetmap.org/copyright">${w.contributors}</a></span></div>
      </section>
      <button hidden id="next" class="dark"></button>
    </aside>
  </div>
  <div class="portable">
    <div class="actions"><button id="export">${w.saveStudy}</button><button id="open">${w.openStudy}</button><input hidden id="project" type="file" accept=".viewafter"></div>
    <p>${w.fileHelp}</p>
  </div>
</main>
<dialog id="sunlight">
  <form method="dialog"><button>${w.close}</button>${chooser}</form>
  <h2>${w.sunTitle}</h2>
  <p>${w.sunInfo}</p>
  <label>${w.latitude}<input type="number" step="any" min="-90" max="90" inputmode="decimal" id="latitude"></label>
  <p id="demoLatitude">${w.demoLatitude}</p>
  <p id="missingLatitude">${w.missingLatitude}</p>
  <div id="chart">
    <p class="legend"><span class="blocked">${w.blocked}</span><span class="clear">${w.unblocked}</span><span class="night">${w.night}</span></p>
    <div id="hours" aria-hidden="true" dir="ltr"></div>
    <h3>${w.blockedHours}</h3>
    <p id="shadeTimes" aria-live="polite"></p>
  </div>
</dialog>
<section id="sheet"></section>
<footer><span>${w.stay}</span><button id="privacy">${w.privacy}</button><button id="erase">${w.erase}</button><a href="https://github.com/Deadlymind/viewafter">${w.github}</a><a href="https://deadlymind.com/en/loadout">${w.loadout}</a></footer>
<dialog id="guide">
  <form method="dialog"><button>${w.close}</button>${chooser}</form>
  <h2>${w.how}</h2>
  <ol>
    <li>${w.guidePhoto}</li>
    <li>${w.guideWindow}</li>
    <li>${w.guidePairs}</li>
    <li>${w.guideOutline}</li>
    <li>${w.guideSun}</li>
    <li>${w.guideBrush}</li>
  </ol>
  <p>${w.keyboard}</p>
  <p>${w.limitations}</p>
  <h3 id="privateNote" tabindex="-1">${w.privacy}</h3>
  <p>${w.privacyText}</p><p>${w.cookie}</p>
  <p>© <a href="https://www.openstreetmap.org/copyright">${w.contributors}</a>. <a href="https://operations.osmfoundation.org/policies/nominatim/">${w.policy}</a></p>
</dialog>`

}
