/** Shared templates are plain-text, reusable message content. Recipients and campaign drafts stay local. */
export function installSharedTemplates({useTemplate}) {
  const trigger = document.getElementById("open-club-templates");
  const dialog = document.createElement("dialog");
  dialog.id = "club-template-library";
  dialog.setAttribute("aria-labelledby","club-template-heading");
  dialog.innerHTML = `
    <header><h2 id="club-template-heading">Recruiting templates</h2><button type="button" data-close aria-label="Close">×</button></header>
    <p data-status role="status"></p>
    <section data-list><div class="club-template-bar"><input type="search" aria-label="Search templates" placeholder="Search templates"><button data-new type="button">New template</button></div><div data-rows></div></section>
    <form data-editor hidden><label>Name<input name="title" required maxlength="100"></label>
    <label>Email type<select name="kind"></select></label><label class="club-template-default"><input type="checkbox" name="is_default"> Use as default for this type</label>
    <label>Subject<input name="subject" required maxlength="240"></label><label>Body<textarea name="body" required maxlength="16000" rows="8"></textarea></label>
    <small>Personalize with {{firstName}}, {{lastName}}, {{name}}, {{email}}, {{roundName}}, {{department}}, {{clubName}} or {{senderName}}.</small>
    <footer><button type="button" data-back>Back to list</button><button type="button" data-use>Use in current draft</button><button class="primary">Save to shared library</button></footer></form>`;
  document.body.append(dialog);
  const el = selector => dialog.querySelector(selector);
  const form = el("form"), controls = form.elements, search = el('[type="search"]');
  const message = text => el("[data-status]").textContent = text;
  const bufferKey = "mailbot:shared-recruiting-template-edit:v1";
  let library = [], kinds = {}, current, initial, busy = false;
  function values() {
    return { title: controls.title.value, kind: controls.kind.value, is_default: controls.is_default.checked,
             subject: controls.subject.value, body: controls.body.value };
  }
  function changed() { return !form.hidden && JSON.stringify(values()) !== initial; }
  function retain() {
    if (!changed()) { sessionStorage.removeItem(bufferKey); return; }
    sessionStorage.setItem(bufferKey, JSON.stringify({current, initial, kinds, values: values()}));
  }
  function close() { retain(); dialog.close(); }
  el("[data-close]").onclick = close;
  dialog.oncancel = event => { event.preventDefault(); close(); };
  form.addEventListener("input", retain);
  form.addEventListener("change", retain);
  async function api(endpoint, options) {
    const response = await fetch("/api/club-templates" + endpoint, options);
    if (!response.headers.get("content-type")?.includes("application/json")) throw Error("The shared library is offline.");
    const body = await response.json();
    if (!response.ok) throw Error(body.error || "The shared library could not be reached.");
    return body;
  }
  function drawRows() {
    const rows = el("[data-rows]");
    rows.replaceChildren();
    for (const item of library.filter(item => item.title.toLowerCase().includes(search.value.trim().toLowerCase()))) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.title + (item.is_default ? " · Default" : "");
      const kind = document.createElement("small");
      kind.textContent = kinds[item.kind];
      button.append(kind);
      button.onclick = () => openEditor(item);
      rows.append(button);
    }
    if (!rows.childElementCount) rows.textContent = "No matching templates.";
  }
  function openEditor(item, edits = item) {
    current = item;
    el("[data-list]").hidden = true;
    form.hidden = false;
    message("");
    controls.kind.replaceChildren(...Object.entries(kinds).map(([key,label]) => new Option(label, key)));
    for (const key of ["title","kind","subject","body"]) controls[key].value = edits[key] || "";
    controls.is_default.checked = !!edits.is_default;
    controls.is_default.disabled = controls.kind.disabled = !!(item.id && item.is_default);
    initial = JSON.stringify(values());
    controls.title.focus();
  }
  async function openList() {
    form.hidden = true;
    el("[data-list]").hidden = false;
    el("[data-new]").disabled = true;
    el("[data-rows]").replaceChildren();
    message("Loading shared templates…");
    try {
      const result = await api("");
      library = result.templates; kinds = result.kinds;
      drawRows(); message("");
      el("[data-new]").disabled = false;
    } catch (error) { message(error.message); }
  }
  trigger.onclick = () => {
    dialog.showModal();
    const raw = sessionStorage.getItem(bufferKey);
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        kinds = saved.kinds;
        openEditor(saved.current, saved.values);
        initial = saved.initial;
        message("Restored your unsaved edits.");
        return;
      } catch { sessionStorage.removeItem(bufferKey); }
    }
    openList();
  };
  search.oninput = drawRows;
  el("[data-new]").onclick = () => openEditor({create_key: crypto.randomUUID(), kind:"general"});
  el("[data-back]").onclick = () => {
    if (changed() && !window.confirm("Discard your edits and open the current shared library?")) return;
    sessionStorage.removeItem(bufferKey);
    openList();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    const endpoint = current.id ? "/" + current.id : "";
    const payload = {...values(), version:current.version, create_key:current.create_key};
    Array.from(form.elements).forEach(control => control.inert = true);
    el("[data-close]").disabled = true;
    try {
      const result = await api(endpoint, {method:current.id ? "PUT" : "POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
      openEditor(result);
      sessionStorage.removeItem(bufferKey);
      message("Saved to the shared recruiting library.");
    } catch (error) { retain(); message(error.message); }
    finally { busy = false; Array.from(form.elements).forEach(control => control.inert = false); el("[data-close]").disabled = false; }
  };
  el("[data-use]").onclick = () => {
    if (!form.reportValidity()) return;
    if (!window.confirm("Replace the subject and message in your current campaign draft?")) return;
    try { useTemplate(values()); close(); } catch (error) { message(error.message); }
  };
}
