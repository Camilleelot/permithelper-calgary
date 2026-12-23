# First Permit

For contractors who need a trade permit in Calgary, especially if it's the first one.

- **Your first permit** (`first-permit.html`): what nobody tells you when you go out on your own, in the order you'll run into it.
- **Permit Filler** (`index.html`): paste in a job and it fills out the City's contractor permit form. A tick means the right words are in the right box. If it isn't sure, you get a cross and do that one yourself. The same page has a practice form and a longer list of permit rules and fees.

Open either file in a browser. There's nothing to install.

Unofficial. Not made or approved by the City of Calgary. The rules and prices are from December 22, 2026, and the City's prices go up every January 1.

## Where Permit Filler stands

- It has only been run on practice forms, never on the City's live one. It finds each box by the name printed beside it, using the names in the City's public manual and paper forms.
- It has read every address in the City's open list (421,093 of them on December 22, 2026), each written up to four ways, and got none of them wrong. When it can't be sure, it says so and leaves that part blank.
- It never clicks Next, ticks the declaration or touches payment. It sends nothing and saves nothing.

## Tests

These need Node.

- `node test.js` checks how it reads addresses and pasted lines. Add `city` to include the City's address list.
- `node test-forms.js` runs it on made-up versions of the form in Chrome or Edge.

## Licence

MIT. See `LICENSE`.
