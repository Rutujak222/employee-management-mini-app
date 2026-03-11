const http = require("http");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "employees.json");

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]", "utf8");
  }
}

function readEmployees() {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_FILE, "utf8");
  return JSON.parse(raw || "[]");
}

function writeEmployees(employees) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(employees, null, 2), "utf8");
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8"
  };

  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendJson(res, 404, { message: "File not found" });
      return;
    }

    res.writeHead(200, { "Content-Type": contentTypes[ext] || "text/plain; charset=utf-8" });
    res.end(content);
  });
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", chunk => {
      body += chunk.toString();
    });

    req.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(new Error("Invalid JSON payload"));
      }
    });

    req.on("error", reject);
  });
}

function validateEmployee(employee) {
  const errors = {};
  const name = String(employee.name || "").trim();
  const email = String(employee.email || "").trim();
  const mobile = String(employee.mobile || "").trim();
  const department = String(employee.department || "").trim();
  const salary = String(employee.salary || "").trim();

  if (!name) {
    errors.name = "Employee name is required";
  }

  if (!email) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address";
  }

  if (!mobile) {
    errors.mobile = "Mobile number is required";
  } else if (!/^\d{10}$/.test(mobile)) {
    errors.mobile = "Mobile number must be exactly 10 digits";
  }

  if (!department) {
    errors.department = "Department is required";
  }

  if (!salary) {
    errors.salary = "Salary is required";
  } else if (Number.isNaN(Number(salary)) || Number(salary) <= 0) {
    errors.salary = "Salary must be a valid positive number";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      name,
      email,
      mobile,
      department,
      salary: Number(salary)
    }
  };
}

function handleApi(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (req.method === "GET" && pathname === "/api/employees") {
    sendJson(res, 200, readEmployees());
    return true;
  }

  if (req.method === "POST" && pathname === "/api/employees") {
    parseBody(req)
      .then(payload => {
        const validation = validateEmployee(payload);

        if (!validation.isValid) {
          sendJson(res, 400, { message: "Validation failed", errors: validation.errors });
          return;
        }

        const employees = readEmployees();
        const newEmployee = {
          id: randomUUID(),
          createdAt: new Date().toISOString(),
          ...validation.data
        };

        employees.push(newEmployee);
        writeEmployees(employees);
        sendJson(res, 201, newEmployee);
      })
      .catch(error => {
        sendJson(res, 400, { message: error.message });
      });

    return true;
  }

  if (req.method === "PUT" && pathname.startsWith("/api/employees/")) {
    const employeeId = pathname.split("/").pop();

    parseBody(req)
      .then(payload => {
        const validation = validateEmployee(payload);

        if (!validation.isValid) {
          sendJson(res, 400, { message: "Validation failed", errors: validation.errors });
          return;
        }

        const employees = readEmployees();
        const index = employees.findIndex(employee => employee.id === employeeId);

        if (index === -1) {
          sendJson(res, 404, { message: "Employee not found" });
          return;
        }

        employees[index] = {
          ...employees[index],
          ...validation.data
        };

        writeEmployees(employees);
        sendJson(res, 200, employees[index]);
      })
      .catch(error => {
        sendJson(res, 400, { message: error.message });
      });

    return true;
  }

  if (req.method === "DELETE" && pathname.startsWith("/api/employees/")) {
    const employeeId = pathname.split("/").pop();
    const employees = readEmployees();
    const filteredEmployees = employees.filter(employee => employee.id !== employeeId);

    if (filteredEmployees.length === employees.length) {
      sendJson(res, 404, { message: "Employee not found" });
      return true;
    }

    writeEmployees(filteredEmployees);
    sendJson(res, 200, { message: "Employee deleted successfully" });
    return true;
  }

  return false;
}

const server = http.createServer((req, res) => {
  try {
    if (handleApi(req, res)) {
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);
    let filePath = path.join(PUBLIC_DIR, url.pathname === "/" ? "index.html" : url.pathname);

    if (!filePath.startsWith(PUBLIC_DIR)) {
      sendJson(res, 403, { message: "Forbidden" });
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    sendFile(res, filePath);
  } catch (error) {
    sendJson(res, 500, { message: "Internal server error" });
  }
});

ensureDataFile();

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
