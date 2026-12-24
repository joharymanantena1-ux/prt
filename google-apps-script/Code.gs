/**
 * Apps Script — réception du formulaire de contact du portfolio.
 *
 * Flux : Front (ContactSection.tsx) → Fonction Vercel (api/contact.mjs) → CE script.
 * Le proxy Vercel POST un JSON : { secret, visitor, name, email, subject, message }.
 *
 * Ce script :
 *   1. Écrit chaque message dans le Google Sheet (avec mise en forme soignée).
 *   2. T'envoie un email de notification.
 *   3. Retourne { result: "success" } — ce que le proxy attend.
 *
 * ─── INSTALLATION (5 min, à faire une seule fois) ───────────────────────────
 *   1. Ouvre ton Sheet. Vérifie son partage : Partager → Accès général → Limité.
 *      Ne mets jamais son lien ici, le dépôt est public.
 *   2. Menu  Extensions → Apps Script.
 *   3. Supprime le code par défaut, colle CE fichier en entier.
 *   4. (Facultatif) Change NOTIFY_EMAIL ci-dessous pour recevoir les notifs ailleurs.
 *   5. Lance une fois la fonction `setupSheet` (menu ▶, choisis setupSheet) pour
 *      créer/styler l'onglet. Autorise les permissions demandées.
 *   6. Déploie : Déployer → Nouveau déploiement → type « Application Web ».
 *        - Exécuter en tant que : Moi
 *        - Accès : Tout le monde
 *      Copie l'URL « /exec ».
 *   7. Sur Vercel (Settings → Environment Variables) :
 *        GOOGLE_SCRIPT_URL = <l'URL /exec copiée>
 *        CONTACT_SECRET    = <une longue valeur au hasard, 32 caractères au moins>
 *      Re-déploie le site.
 *   8. Ici, Paramètres du projet (roue dentée) → Propriétés du script → ajoute
 *        CONTACT_SECRET, avec la même valeur. Ne l'écris jamais dans ce fichier :
 *      le dépôt est public. Sans elle, le script refuse tous les messages.
 *
 *   À chaque modif du script, refais « Déployer → Gérer les déploiements →
 *   crayon → Nouvelle version » pour que l'URL reflète les changements.
 * ────────────────────────────────────────────────────────────────────────────
 */

// ── Config ──────────────────────────────────────────────────────────────────
var SHEET_NAME   = "Messages";          // onglet où sont écrits les messages
var NOTIFY_EMAIL = "";                   // laisse vide = utilise ton email de compte Google
var TIMEZONE     = "Indian/Antananarivo"; // fuseau pour l'horodatage
var BRAND        = "#14b8a6";            // teal — accent du portfolio (en-têtes)

// Longueur minimale du secret partagé avec Vercel (même règle : api/contact.mjs).
var MIN_SECRET = 32;

// Limite commune à tous les serveurs Vercel. Elle protège aussi le quota
// d'emails du compte Google.
var LIMIT_WINDOW = 600; // secondes (10 min)
var LIMIT_TOTAL  = 30;  // messages acceptés par période, tous visiteurs réunis
var LIMIT_VISITOR = 5;  // et par visiteur (une empreinte, jamais son adresse IP)

// Mêmes longueurs maximales que le formulaire et api/contact.mjs.
var MAX_LENGTH = { name: 120, email: 254, subject: 200, message: 10000 };

var HEADERS = ["Date", "Nom", "Email", "Sujet", "Message", "Statut"];

// ── Endpoint POST (appelé par le proxy Vercel) ───────────────────────────────
function doPost(e) {
  try {
    var data = parsePayload(e);

    // Avant tout le reste : seul le site connaît le secret.
    if (!isTrusted(data.secret)) {
      console.error("Appel refusé : secret absent ou différent.");
      return jsonOut({ result: "error", reason: "forbidden" });
    }

    var name    = cleanField(data.name,    MAX_LENGTH.name);
    var email   = cleanField(data.email,   MAX_LENGTH.email);
    var subject = cleanField(data.subject, MAX_LENGTH.subject);
    var message = cleanField(data.message, MAX_LENGTH.message);

    if (!name || !email || !message) {
      return jsonOut({ result: "error", reason: "missing_fields" });
    }
    if (isRateLimited(data.visitor)) {
      return jsonOut({ result: "error", reason: "rate_limited" });
    }

    var when = new Date();
    saveMessage([when, name, email, subject, message, "Nouveau"]);

    // Le message est enregistré : un quota d'emails dépassé ne doit pas faire
    // croire au visiteur que l'envoi a échoué.
    try {
      notify(name, email, subject, message, when);
    } catch (mailError) {
      console.error("Notification non envoyée : " + mailError);
    }

    return jsonOut({ result: "success" });
  } catch (err) {
    console.error(err);
    return jsonOut({ result: "error", reason: "internal_error" });
  }
}

// ── Sécurité ─────────────────────────────────────────────────────────────────
// Compare avec la propriété CONTACT_SECRET, en lisant toujours tout : la durée
// ne dit rien sur le nombre de caractères justes.
function isTrusted(given) {
  var secret = PropertiesService.getScriptProperties().getProperty("CONTACT_SECRET") || "";
  if (secret.length < MIN_SECRET || typeof given !== "string") return false;
  var difference = secret.length ^ given.length;
  for (var i = 0; i < secret.length; i++) {
    difference |= secret.charCodeAt(i) ^ given.charCodeAt(i % (given.length || 1));
  }
  return difference === 0;
}

// Texte brut, sans l'apostrophe de protection que le proxy ajoute déjà.
function cleanField(value, max) {
  return String(value == null ? "" : value)
    .trim()
    .replace(/^'(?='*\s*[=+\-@\uff1d\uff0b\uff0d\uff20])/, "")
    .slice(0, max);
}

// Une cellule qui commence par = + - ou @ devient une formule, dans Sheets ou dans
// Excel après un export (formes larges comprises). L'apostrophe demande de la garder
// en texte ; elle ne s'affiche pas.
var FORMULA = /^'*\s*[=+\-@\uff1d\uff0b\uff0d\uff20]/;
function asPlainText(value) {
  return typeof value === "string" && FORMULA.test(value) ? "'" + value : value;
}

// Compte les messages de la période en cours, sous verrou. Ce cache est commun à
// tous les serveurs Vercel. Un message refusé ne compte pas dans le total.
function isRateLimited(visitor) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var cache = CacheService.getScriptCache();
    var now = Math.floor(Date.now() / 1000);
    var period = Math.floor(now / LIMIT_WINDOW);
    // Tout s'efface à la fin de la période : dix minutes au plus.
    var left = LIMIT_WINDOW - (now % LIMIT_WINDOW);
    var who = /^[0-9a-f]{32}$/.test(visitor) ? visitor : "unknown";
    var all = "messages-" + period;
    var own = "visitor-" + who + "-" + period;
    var total = Number(cache.get(all) || 0);
    var count = Number(cache.get(own) || 0);
    if (total >= LIMIT_TOTAL || count >= LIMIT_VISITOR) return true;
    cache.put(all, String(total + 1), left);
    cache.put(own, String(count + 1), left);
    return false;
  } finally {
    lock.releaseLock();
  }
}

// Écriture + mise en forme sous verrou : deux messages simultanés ne se
// mélangent pas (la mise en forme vise la dernière ligne).
function saveMessage(values) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getOrCreateSheet();
    sheet.appendRow(values.map(asPlainText));
    // Le message est écrit : un souci de style ne doit pas annuler le succès.
    try {
      styleLastRow(sheet, values[2]);
    } catch (styleError) {
      console.error("Mise en forme incomplète : " + styleError);
    }
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

// Réponse à un GET (utile pour tester l'URL dans le navigateur).
function doGet() {
  return jsonOut({ result: "ok", info: "Contact endpoint actif. Utilise POST." });
}

// ── Lecture du payload (JSON ou form-encoded, par sécurité) ───────────────────
function parsePayload(e) {
  if (!e) return {};
  if (e.postData && e.postData.contents) {
    try { return JSON.parse(e.postData.contents); } catch (_) { /* fallthrough */ }
  }
  return (e.parameter) || {};
}

// ── Feuille : création + mise en forme de l'en-tête ──────────────────────────
function getOrCreateSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    applyHeader(sheet);
  }
  return sheet;
}

function applyHeader(sheet) {
  var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  headerRange.setValues([HEADERS]);
  headerRange
    .setBackground(BRAND)
    .setFontColor("#ffffff")
    .setFontWeight("bold")
    .setFontSize(11)
    .setVerticalAlignment("middle")
    .setHorizontalAlignment("left");

  sheet.setRowHeight(1, 34);
  sheet.setFrozenRows(1);

  // Largeurs de colonnes : Date, Nom, Email, Sujet, Message, Statut
  var widths = [160, 150, 220, 220, 420, 100];
  for (var i = 0; i < widths.length; i++) {
    sheet.setColumnWidth(i + 1, widths[i]);
  }

  // Masque les colonnes au-delà de F pour une feuille épurée.
  var maxCols = sheet.getMaxColumns();
  if (maxCols > HEADERS.length) {
    sheet.deleteColumns(HEADERS.length + 1, maxCols - HEADERS.length);
  }
}

// ── Mise en forme de la dernière ligne ajoutée ───────────────────────────────
function styleLastRow(sheet, email) {
  var row = sheet.getLastRow();
  var range = sheet.getRange(row, 1, 1, HEADERS.length);

  // Lignes alternées (zébré) pour la lisibilité.
  range.setBackground(row % 2 === 0 ? "#f3faf9" : "#ffffff");
  range.setVerticalAlignment("top");
  range.setWrap(true);
  range.setFontSize(10);
  range.setBorder(false, false, true, false, false, false, "#e2e8f0", SpreadsheetApp.BorderStyle.SOLID);

  // Date lisible.
  sheet.getRange(row, 1).setNumberFormat("dd/mm/yyyy hh:mm");

  // Email cliquable, par un lien et non par une formule.
  sheet.getRange(row, 3).setRichTextValue(
    SpreadsheetApp.newRichTextValue()
      .setText(email)
      .setLinkUrl("mailto:" + encodeURIComponent(email).replace("%40", "@"))
      .build()
  );

  // Statut « Nouveau » mis en valeur (badge teal).
  sheet.getRange(row, 6)
    .setBackground("#ccfbf1")
    .setFontColor("#0f766e")
    .setFontWeight("bold")
    .setHorizontalAlignment("center");

  // Hauteur de ligne confortable.
  sheet.setRowHeight(row, 28);
}

// ── Notification email ───────────────────────────────────────────────────────
function notify(name, email, subject, message, when) {
  var to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
  if (!to) return;

  var dateStr = Utilities.formatDate(when, TIMEZONE, "dd/MM/yyyy 'à' HH:mm");
  var subjLine = "📨 Nouveau message portfolio" + (subject ? " — " + subject : "");

  var html =
    '<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:auto;">' +
      '<div style="background:' + BRAND + ';color:#fff;padding:18px 22px;border-radius:10px 10px 0 0;">' +
        '<h2 style="margin:0;font-size:17px;">Nouveau message depuis le portfolio</h2>' +
        '<p style="margin:4px 0 0;font-size:12px;opacity:.85;">' + dateStr + '</p>' +
      '</div>' +
      '<div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;padding:22px;">' +
        row("Nom", escapeHtml(name)) +
        row("Email", '<a href="mailto:' + escapeHtml(encodeURIComponent(email).replace("%40", "@")) + '" style="color:#0f766e;">' + escapeHtml(email) + '</a>') +
        (subject ? row("Sujet", escapeHtml(subject)) : "") +
        '<div style="margin-top:14px;padding-top:14px;border-top:1px solid #e2e8f0;">' +
          '<div style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b;margin-bottom:6px;">Message</div>' +
          '<div style="white-space:pre-wrap;font-size:14px;color:#0f172a;line-height:1.6;">' + escapeHtml(message) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  MailApp.sendEmail({
    to: to,
    subject: subjLine,
    replyTo: email,            // répondre = répondre directement au visiteur
    htmlBody: html,
    name: "Portfolio — Contact",
  });
}

function row(label, value) {
  return '<div style="margin-bottom:8px;">' +
    '<span style="display:inline-block;width:70px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b;">' + label + '</span>' +
    '<span style="font-size:14px;color:#0f172a;">' + value + '</span>' +
  '</div>';
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// ── Réponse JSON ──────────────────────────────────────────────────────────────
function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── À lancer UNE fois manuellement pour préparer/styler l'onglet ──────────────
function setupSheet() {
  var sheet = getOrCreateSheet();
  applyHeader(sheet);
  SpreadsheetApp.getUi().alert('Feuille "' + SHEET_NAME + '" prête ✅');
}

// ── Test rapide (lance-la pour vérifier l'écriture + l'email) ─────────────────
function testInsert() {
  doPost({
    postData: {
      contents: JSON.stringify({
        secret: PropertiesService.getScriptProperties().getProperty("CONTACT_SECRET"),
        name: "Test Visiteur",
        email: "test@example.com",
        subject: "Bonjour 👋",
        message: "Ceci est un message de test.\nDeuxième ligne pour vérifier le retour à la ligne.",
      }),
    },
  });
}
