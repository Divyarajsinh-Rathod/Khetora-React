# Khetora - React CRUD (Lab Exercise 5 & 6)

Smart-farming module "Field Observation Records" built with React (Vite) and JSON Server.

## How to run
1. Install Node.js 18 or newer (https://nodejs.org)
2. Open a terminal in this folder and run:

       npm install
       npm start

3. Open http://localhost:5173 in the browser.
   (`npm start` runs JSON Server on port 3001 and the React app on port 5173 together.)

To run them separately, use two terminals: `npm run server` and `npm run dev`.

## Files
- db.json                         database (JSON Server), the "records" list
- src/App.jsx                     main component: state, CRUD handlers, search
- src/api.js                      fetch calls: GET, POST, PUT, DELETE
- src/components/RecordForm.jsx   one form for Create and Update (text, number, date, select, radio, textarea)
- src/components/RecordCard.jsx   reusable card for one record
- src/components/Field.jsx        reusable label + input wrapper
- src/components/SearchBar.jsx    bonus search box
- src/styles.css                  responsive CSS

## Demo outline (5-7 minutes)
1. (30s) Problem: farmers need field records in one place. Part 1 was HTML/JS, now it is React.
2. (1m) Folder structure and the components; show how App passes props.
3. (1m) useState in App (records, editing, search, message) and useEffect for loading.
4. (1m) READ: open the page, the cards come from db.json through GET.
5. (1m) CREATE: fill the form (text, select, radio, number, date), submit, show the new card and db.json.
6. (1m) UPDATE: click Edit, the same form fills with the record, change a value, press Update.
7. (30s) DELETE: click Delete, confirm, the card and its db.json entry disappear.
8. (30s) SEARCH: type "rice", the list filters while typing.
9. (30s) Resize the browser to show the responsive layout.

## Common problems
- "Cannot reach JSON Server" message: you started only the React app. Use `npm start`.
- Port already in use: close the other app, or change 3001 in package.json and src/api.js.
