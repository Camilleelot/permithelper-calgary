# First Permit

For contractors who need a trade permit in Calgary, especially if it's the first one. It covers gas, furnace and HVAC work.

The site: https://camilleelot.github.io/permithelper-calgary/

- **Front page** (`index.html`): the short answers.
- **Your first permit** (`first-permit.html`): what nobody tells you when you go out on your own, in the order you'll run into it.
- **Permit Filler** (`permit-filler.html`): paste in a job and it fills out the City's contractor permit form. A tick means the right words are in the right box. If it isn't sure, you get a cross and do that one yourself. The same page has a practice form and a longer list of permit rules and fees.

You can also download the files and open `index.html` in a browser. There's nothing to install.

Unofficial. Not made or approved by the City of Calgary. The rules and prices are from December 22, 2026.

## Updating the prices

The City puts out a new price list each year. Once 2026 is over, every page starts saying that its prices are from 2026. To bring them up to date:

1. Search the three pages for `$` and `2026`, and change what's out of date.
2. Change the year in `prices.js`. That takes the note down until the year after.

## Where Permit Filler stands

- It has only been run on practice forms, never on the City's live one. It finds each box by the name printed beside it, using the names in the City's public manual and paper forms.
- It has read every address in the City's open list (421,093 of them on December 22, 2026), each written up to four ways, and got none of them wrong. When it can't be sure, it says so and leaves that part blank.
- It never clicks Next, ticks the declaration or touches payment. It sends nothing and saves nothing.

## Tests

These need Node.

- `node test.js` checks how it reads addresses and pasted lines. Add `city` to include the City's address list.
- `node test-forms.js` runs it on made-up versions of the form in Chrome or Edge.

## Licence

MIT. See `LICENSE`. The fonts have their own licence, in `fonts/OFL.txt`.
