// Text written by the scripts is in Portuguese and goes through tr(). The English home page (/en/, made by api/en.js) loads
// assets/js/i18n-en.js first, whose I18N_EN maps each Portuguese string to English; everywhere else tr() returns it as is.
// "{name}" in a string is filled from vars
window.tr = function (pt, vars) {
  const text = (window.I18N_EN && window.I18N_EN[pt]) || pt;
  return vars ? text.replace(/\{(\w+)\}/g, (_, key) => vars[key]) : text;
};
window.LOCALE = window.I18N_EN ? "en-US" : "pt-BR";
// How long ago a calendar day ("YYYY-MM-DD") was, counted in São Paulo days
window.dayAgo = function (date) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(date)) / 86400000));
  if (days === 0) return tr("hoje");
  return days === 1 ? tr("ontem") : tr("há {n} dias", { n: days });
};
