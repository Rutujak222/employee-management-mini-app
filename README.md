# Employee Management Mini Application

This is a full-stack employee management mini application built for a fresher-level assessment.

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js
- Database: Local JSON file

## Features

- Add employee records
- Client-side and server-side validation
- Display employee data in a table
- Delete employee records
- Bonus: Edit and update employee records

## Validation Rules

- All fields are mandatory
- Email must be in valid format
- Mobile number must be exactly 10 digits
- Salary must be a positive number

## Project Structure

```text
robokid/
  data/
    employees.json
  public/
    app.js
    index.html
    styles.css
  package.json
  server.js
```

## How to Run

1. Install Node.js if it is not already installed.
2. Open a terminal in the project folder.
3. Start the application:

```bash
npm start
```

4. Open `http://localhost:3000` in your browser.

## API Endpoints

- `GET /api/employees` - Fetch all employees
- `POST /api/employees` - Create a new employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee

## Submission Notes

- The project stores employee records in `data/employees.json`.
- No external packages are required, which keeps setup simple for evaluation.
