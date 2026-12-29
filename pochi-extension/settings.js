async function setup() {
  const defaults = {enabled:true, roam:false, reminders:false};
  const settings = await chrome.storage.local.get(defaults);
  const fields = {};
  function update() {
    const enabled = fields.enabled.checked;
    const roam = fields.roam.checked;
    fields.roam.disabled = !enabled;
    fields.reminders.disabled = !enabled || !roam;
    document.getElementById('hint').textContent = !enabled
      ? 'The ordinary animated preview stays on the profile.'
      : roam ? 'Reminders count only time spent with the profile visible.'
      : 'Move the pointer or tap inside her study. Break reminders are available when Pochi explores the page.';
  }
  for (const key of Object.keys(defaults)) {
    const field = document.getElementById(key);
    fields[key] = field;
    field.checked = settings[key];
    field.disabled = false;
    field.addEventListener('change', () => {
      update();
      chrome.storage.local.set({[key]: field.checked});
    });
  }
  update();
}
setup();
