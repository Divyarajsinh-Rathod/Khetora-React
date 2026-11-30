# Exercise 8 — REST API Testing Guide

Start the backend first (`cd server && npm start`). Use Postman or Thunder Client.

Base URL: `http://localhost:3001`

## 1. Health check

- Method: `GET`
- URL: `/health`
- Expected: HTTP `200`, JSON with `status: "ok"` and `database: "SQLite"`.

## 2. Read every field record

- Method: `GET`
- URL: `/api/items`
- Expected: HTTP `200`, JSON array of field observation records.

## 3. Read one record (path parameter)

- Method: `GET`
- URL: `/api/items/1`
- Expected: HTTP `200` and one record, or `404` if that ID is not present.

## 4. Filter by crop (query parameter)

- Method: `GET`
- URL: `/api/items?category=Tomato`
- Expected: HTTP `200`; all returned records have crop Tomato.

Other supported examples:

- `/api/items?soil=Dry`
- `/api/items?search=Ramesh`
- `/api/items?category=Rice&soil=Wet`

## 5. Create a record

- Method: `POST`
- URL: `/api/items`
- Header: `Content-Type: application/json`
- Body → raw → JSON:

```json
{
  "farmer": "Test Farmer",
  "crop": "Chilli",
  "soil": "Medium",
  "moisture": 55,
  "date": "2026-11-27",
  "note": "Testing the Khetora Exercise 8 API."
}
```

- Expected: HTTP `201` and the created record including its generated ID.

## 6. Update that record

Use the ID returned by POST.

- Method: `PUT`
- URL: `/api/items/REPLACE_WITH_ID`
- Header: `Content-Type: application/json`
- Body: send all required fields again, for example:

```json
{
  "farmer": "Test Farmer Updated",
  "crop": "Chilli",
  "soil": "Wet",
  "moisture": 72,
  "date": "2026-11-27",
  "note": "Updated field observation for API testing."
}
```

- Expected: HTTP `200` and updated record.

## 7. Delete that record

- Method: `DELETE`
- URL: `/api/items/REPLACE_WITH_ID`
- Expected: HTTP `200` and a success message.

## 8. Input validation

Try a POST request with `farmer` empty, soil set to `Unknown`, or moisture set to `150`.

- Expected: HTTP `400` and a readable validation message.

## 9. Database evidence

The database file is created at `server/khetora.db`. Open it using DB Browser for SQLite and select the `field_records` table to show the saved rows. Take a screenshot of the table for the assignment evidence.

## Suggested screenshots for submission

1. Backend terminal showing the server running.
2. `GET /api/items` response.
3. `GET /api/items/1` response.
4. Crop-filtered query response.
5. POST create response.
6. PUT update response.
7. DELETE response.
8. Validation error response.
9. React page showing created/updated/deleted records.
10. SQLite `field_records` table in DB Browser.
