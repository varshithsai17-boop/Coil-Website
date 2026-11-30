/*
  COIL site settings. This is the only file you need to edit to open registration.

  HOW TO OPEN REGISTRATION
  1. Create the Google Form (or one form per theme).
  2. In the form, click Send > the link icon, and copy the link.
  3. Paste it between the quotes after formUrl below, and save this file.
     The "Opens December 2026" panel on the page is replaced by the form itself.

  One form for all themes:   fill in formUrl only.
  A separate form per theme: fill in themeFormUrls. The page then shows a
                             theme picker above the form.
*/
window.COIL_CONFIG = {
  // Single registration form (Google Form link). Leave "" while registration is closed.
  formUrl: "",

  // Optional: one form per theme. Leave "" for themes that share the main form.
  themeFormUrls: {
    1: "",
    2: "",
    3: "",
    4: "",
    5: ""
  },

  // Shown in the top bar while registration is closed.
  closedLabel: "Registrations open December 2026",

  // Shown in the top bar once a form link is set.
  openLabel: "Registrations are open",

  // Optional enquiries email shown in the footer, for example "coil@christuniversity.in".
  contactEmail: ""
};
