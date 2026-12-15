/*
  COIL site settings. This is the only file to edit for registration.

  Each theme has its own Google Form and its own closing date.
    formUrl  the form's link (in the form: Send > link icon > Copy). Leave "" to hide the Register button.
    closes   last day to register, as YEAR-MONTH-DAY. After that day (India time) the page shows "Closed".

  The dates shown on the page are taken from here, so change a date in this file only.
*/
window.COIL_CONFIG = {
  themes: {
    1: { formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSdyHW95z3qgSyiNUcOQCvjdVBZ23J7aF58m1y5zJ6olFJON2Q/viewform", closes: "2027-01-25" },
    2: { formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSc2L9nEGVyXrDcx4_61zKVJS5QrPheajJdcZPKqZRJ5bvTj9w/viewform", closes: "2027-01-20" },
    3: { formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSfVZlY1qtTFISh9Re8uMq0s5tGN2k2lusGQR0L3-FBPs8WLiQ/viewform", closes: "2027-01-25" },
    4: { formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSeFdpGaKzub1TCDL-MmkdRmoQZZFxEVMy4vbabPBdl-ILmL_Q/viewform", closes: "2027-01-25" },
    5: { formUrl: "https://docs.google.com/forms/d/e/1FAIpQLSc4Sd8HxOqZQZ4pSiAs9OTdM6WncrEy6AoqP1HanDYKympFgA/viewform", closes: "2027-01-25" }
  },

  // Shown in the top bar while no form link is set.
  closedLabel: "Registrations open December 2026",

  // Shown in the top bar once at least one theme is open for registration.
  openLabel: "Registrations are open",

  // Optional enquiries email shown in the footer, for example "coil@christuniversity.in".
  contactEmail: "coil.programme.brc@christuniversity.in"
};
