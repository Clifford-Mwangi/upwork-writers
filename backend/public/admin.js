document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  if (!token) return (window.location.href = "/login.html");

  const logoutBtn = document.getElementById("logoutBtn");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("token");
      window.location.href = "/login.html";
    });
  }

  // ----- LOAD PAYMENT REQUESTS -----
  async function loadPaymentRequests() {
    const tbody = document.querySelector("#paymentTable tbody");

    tbody.innerHTML = "<tr><td colspan='5'>Loading...</td></tr>";

    try {
      const res = await fetch("/api/payments/requests", {
        headers: { Authorization: "Bearer " + token },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const requests = await res.json();

      if (!Array.isArray(requests)) {
        throw new Error("Invalid data format from server");
      }

      tbody.innerHTML = "";

      if (!requests.length) {
        tbody.innerHTML = "<tr><td colspan='5'>No payment requests.</td></tr>";
        return;
      }

      requests.forEach((req) => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
          <td>${req.userPhone || "-"}</td>
          <td>${req.mpesaMessage || "-"}</td>
          <td>${req.batchSize || "-"}</td>
          <td>${req.status || "Pending"}</td>
          <td>
            <button class="approveBtn" data-id="${req._id}">Approve</button>
            <button class="rejectBtn" data-id="${req._id}">Reject</button>
          </td>
        `;

        tbody.appendChild(tr);
      });

      // ----- Attach approve/reject handlers -----

      document.querySelectorAll(".approveBtn").forEach((btn) => {
        btn.addEventListener("click", () =>
          handlePaymentAction(btn.dataset.id, true),
        );
      });

      document.querySelectorAll(".rejectBtn").forEach((btn) => {
        btn.addEventListener("click", () =>
          handlePaymentAction(btn.dataset.id, false),
        );
      });
    } catch (err) {
      console.error("Failed to load payment requests:", err);

      tbody.innerHTML =
        "<tr><td colspan='5'>Error loading payment requests</td></tr>";
    }
  }

  // ----- APPROVE / REJECT PAYMENT -----
  async function handlePaymentAction(id, approve) {
    try {
      const res = await fetch("/api/payments/approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ paymentId: id, approve }),
      });

      const data = await res.json();

      alert(data.message || (approve ? "Approved" : "Rejected"));

      loadPaymentRequests();
    } catch (err) {
      console.error("Payment action failed:", err);

      alert("Action failed. Try again.");
    }
  }

  // ----- LOAD SUBMITTED JOBS -----
  async function loadSubmittedJobs() {
    const table = document.getElementById("submittedJobsTable");

    if (!table) return;

    try {
      const res = await fetch("/api/jobs/submissions", {
        headers: { Authorization: "Bearer " + token },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const jobs = await res.json();

      table.innerHTML = "";

      if (!jobs.length) {
        table.innerHTML = "<tr><td colspan='5'>No submitted jobs</td></tr>";
        return;
      }

      jobs.forEach((job) => {
        const row = document.createElement("tr");

        row.innerHTML = `
          <td>${job.title}</td>
          <td>${job.assignedTo}</td>
          <td>Ksh ${job.price}</td>
          <td>${job.batch || "-"}</td>
          <td>Submitted</td>
        `;

        table.appendChild(row);
      });
    } catch (err) {
      console.error("Failed to load submitted jobs:", err);
    }
  }

  // ----- INIT -----
  loadPaymentRequests();
  loadSubmittedJobs();
});
