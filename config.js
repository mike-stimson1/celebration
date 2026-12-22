// Everything a guest reads on the invitation page is set here.
window.WEDDING = {
  // Web app URL from the Google Sheet's Apps Script deployment (ends in /exec).
  // Leave empty to preview the page with a sample guest.
  apiUrl: 'https://script.google.com/macros/s/AKfycbw6iq88s3tfuNrk3JbvA4NS4eKlDrAR5i4KJdFyhxghYAJKUfj0Sude1Me4Fl68fuq0dA/exec',

  partnerOne: 'Michael',
  partnerTwo: 'Samantha',

  intro: 'Please join us to celebrate the marriage of',
  request: 'We\u2019ll already be married, so come and raise a glass with us',

  date: 'Saturday, 6 March 2027',
  time: '2pm \u2013 6pm',
  venue: '38b Koonga Avenue',
  address: 'Rostrevor SA 5073',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=38b+Koonga+Avenue+Rostrevor+SA+5073',
  after: 'Cocktails, nibbles & drinks',
  afterNote: 'Low-key and easy. No sit-down meal, no formalities.',
  parking: 'Please leave the space at the house free. Come by Uber, or park on a nearby street and walk a minute or so.',
  rsvpBy: '',                       // e.g. '1 February 2027'; empty hides the line

  footer: 'We can\u2019t wait to celebrate with you'
};
