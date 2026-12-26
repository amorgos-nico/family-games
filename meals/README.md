# Meal Planner

Choose a dish for each day and get one shopping list. A plain web page: no server, no accounts, no tracking.

- `dishes.js`: the dishes and ingredients, with amounts for two people.
- `logic.js`: adding up the list, what we don't eat, filling a week, reading links.
- `store.js`: the only file that knows where data is kept. Today that is the phone itself.
- `app.js`, `style.css`: the screens.
- Wishes and week plans travel in a link, after the `#`, so they are not sent to the web host.

Run `node dev/check.js` after a change, and `node dev/test.js` to play it in a test browser.
