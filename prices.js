// The prices on these pages are from the year below. Once that year is over, every page
// says so at the top. When you update the prices, change the year here too.
const PRICES_FROM = 2026;

if (new Date().getFullYear() > PRICES_FROM) {
  const note = document.createElement('p'), link = document.createElement('a');
  link.href = 'https://www.calgary.ca/content/dam/www/pda/pd/documents/fees/building-and-trade-permit-fee-schedule.pdf';
  link.textContent = 'the City’s fee schedule';
  note.className = 'old';
  note.append(`The prices here are from ${PRICES_FROM}, and the City puts out a new list each year. Check `, link, ' before you quote.');
  document.querySelector('.head').append(note);
}
