const form = document.getElementById("employeeForm");
const formTitle = document.getElementById("formTitle");
const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");
const statusMessage = document.getElementById("statusMessage");
const tableBody = document.getElementById("employeeTableBody");

const fields = {
  employeeId: document.getElementById("employeeId"),
  name: document.getElementById("name"),
  email: document.getElementById("email"),
  mobile: document.getElementById("mobile"),
  department: document.getElementById("department"),
  salary: document.getElementById("salary")
};

const errorFields = {
  name: document.getElementById("nameError"),
  email: document.getElementById("emailError"),
  mobile: document.getElementById("mobileError"),
  department: document.getElementById("departmentError"),
  salary: document.getElementById("salaryError")
};

function clearErrors() {
  Object.values(errorFields).forEach(node => {
    node.textContent = "";
  });
}

function resetForm() {
  form.reset();
  fields.employeeId.value = "";
  formTitle.textContent = "Add Employee";
  submitButton.textContent = "Save Employee";
  cancelButton.classList.add("hidden");
  clearErrors();
}

function getFormValues() {
  return {
    name: fields.name.value.trim(),
    email: fields.email.value.trim(),
    mobile: fields.mobile.value.trim(),
    department: fields.department.value.trim(),
    salary: fields.salary.value.trim()
  };
}

function validateForm(values) {
  const errors = {};

  if (!values.name) {
    errors.name = "Employee name is required";
  }

  if (!values.email) {
    errors.email = "Email is required";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = "Enter a valid email address";
  }

  if (!values.mobile) {
    errors.mobile = "Mobile number is required";
  } else if (!/^\d{10}$/.test(values.mobile)) {
    errors.mobile = "Mobile number must be exactly 10 digits";
  }

  if (!values.department) {
    errors.department = "Department is required";
  }

  if (!values.salary) {
    errors.salary = "Salary is required";
  } else if (Number(values.salary) <= 0) {
    errors.salary = "Salary must be greater than zero";
  }

  return errors;
}

function renderErrors(errors) {
  clearErrors();
  Object.entries(errors).forEach(([key, value]) => {
    if (errorFields[key]) {
      errorFields[key].textContent = value;
    }
  });
}

async function fetchEmployees() {
  statusMessage.textContent = "Loading data...";

  try {
    const response = await fetch("/api/employees");
    if (!response.ok) {
      throw new Error("Failed to load employees");
    }

    const employees = await response.json();
    renderTable(employees);
    statusMessage.textContent = `${employees.length} employee record(s) found`;
  } catch (error) {
    tableBody.innerHTML = '<tr><td colspan="6" class="empty">Unable to load employee records.</td></tr>';
    statusMessage.textContent = error.message;
  }
}

function renderTable(employees) {
  if (!employees.length) {
    tableBody.innerHTML = '<tr><td colspan="6" class="empty">No employee records yet.</td></tr>';
    return;
  }

  tableBody.innerHTML = employees
    .map(employee => {
      return `
        <tr>
          <td>${employee.name}</td>
          <td>${employee.email}</td>
          <td>${employee.mobile}</td>
          <td>${employee.department}</td>
          <td>${employee.salary}</td>
          <td>
            <div class="row-actions">
              <button class="btn-edit" data-id="${employee.id}" type="button">Edit</button>
              <button class="btn-delete" data-id="${employee.id}" type="button">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function saveEmployee(values) {
  const employeeId = fields.employeeId.value;
  const isEdit = Boolean(employeeId);
  const endpoint = isEdit ? `/api/employees/${employeeId}` : "/api/employees";
  const method = isEdit ? "PUT" : "POST";

  const response = await fetch(endpoint, {
    method,
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(values)
  });

  const data = await response.json();

  if (!response.ok) {
    if (data.errors) {
      renderErrors(data.errors);
    }
    throw new Error(data.message || "Failed to save employee");
  }

  return data;
}

async function deleteEmployee(employeeId) {
  const response = await fetch(`/api/employees/${employeeId}`, { method: "DELETE" });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete employee");
  }
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const values = getFormValues();
  const errors = validateForm(values);

  if (Object.keys(errors).length > 0) {
    renderErrors(errors);
    statusMessage.textContent = "Fix the highlighted validation errors.";
    return;
  }

  clearErrors();
  statusMessage.textContent = "Saving employee...";

  try {
    await saveEmployee(values);
    resetForm();
    await fetchEmployees();
    statusMessage.textContent = "Employee saved successfully.";
  } catch (error) {
    statusMessage.textContent = error.message;
  }
});

cancelButton.addEventListener("click", () => {
  resetForm();
  statusMessage.textContent = "Edit cancelled.";
});

tableBody.addEventListener("click", async event => {
  const target = event.target;
  const employeeId = target.dataset.id;

  if (!employeeId) {
    return;
  }

  if (target.classList.contains("btn-delete")) {
    statusMessage.textContent = "Deleting employee...";

    try {
      await deleteEmployee(employeeId);
      await fetchEmployees();
      if (fields.employeeId.value === employeeId) {
        resetForm();
      }
      statusMessage.textContent = "Employee deleted successfully.";
    } catch (error) {
      statusMessage.textContent = error.message;
    }
  }

  if (target.classList.contains("btn-edit")) {
    const row = target.closest("tr");
    const cells = row.querySelectorAll("td");

    fields.employeeId.value = employeeId;
    fields.name.value = cells[0].textContent;
    fields.email.value = cells[1].textContent;
    fields.mobile.value = cells[2].textContent;
    fields.department.value = cells[3].textContent;
    fields.salary.value = cells[4].textContent;

    formTitle.textContent = "Edit Employee";
    submitButton.textContent = "Update Employee";
    cancelButton.classList.remove("hidden");
    clearErrors();
    statusMessage.textContent = "Editing selected employee.";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

fetchEmployees();
