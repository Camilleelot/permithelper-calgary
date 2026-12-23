# First Permit

For contractors who need a trade permit in Calgary, especially if it's the first one. It covers gas, furnace and HVAC work.

The site: https://camilleelot.github.io/permithelper-calgary/

- **Front page** (`index.html`): the short answers.
- **Your first permit** (`first-permit.html`): what nobody tells you when you go out on your own, in the order you'll run into it.
- **Permit Filler** (`permit-filler.html`): paste in a job and it fills out the City's contractor permit form in seconds. It exists because that form can time out after about 10 minutes, and it doesn't tell you until you submit. A tick means the right words are in the right box. If it isn't sure, you get a cross and do that one yourself. A timer turns red as you get close to 10 minutes. The same page has a practice form and a longer list of permit rules and fees.

You can also download the files and open `index.html` in a browser. There's nothing to install.

Unofficial. Not made or approved by the City of Calgary. The rules and prices are from December 22, 2026.

## Updating the prices

The City puts out a new price list each year. Once 2026 is over, every page starts saying that its prices are from 2026. To bring them up to date:

1. Search the three pages for `$` and `2026`, and change what's out of date.
2. Change the year in `prices.js`. That takes the note down until the year after.

## Where Permit Filler stands

- Version 1 got its first try on the City's live form on December 23, 2026. The job name, job number and description went in, but the address and cost didn't. Version 2 finds each box by the City's own field name, like `TotalJobCost`, and only goes by the words printed beside it when there isn't one. It has been used to book one real permit so far, in December 2026. Version 3 only adds the timer.
- The timer only knows how long the page has been open, not whether the City has timed you out. The 10 minutes is from real use (the City's own guide says 30). To change it, look for `TIMES_OUT`.
- Bookmarks don't update themselves. When you change the tool, add one to `VERSION` in `permit-filler.html`, so people can tell which one they have.
- On December 23, 2026, version 2 read every address in the City's open list (421,093 of them), each written up to seven ways, and got none of them wrong. When it can't be sure, it says so and leaves that part blank.
- It never clicks Next, ticks the declaration or touches payment. It sends nothing and saves nothing.

## Tests

These need Node.

- `node test.js` checks how it reads addresses and pasted lines. Add `city` to include the City's address list.
- `node test-forms.js` runs it on made-up versions of the form in Chrome or Edge.

## Licence

MIT. See `LICENSE`. The fonts have their own licence, in `fonts/OFL.txt`.
