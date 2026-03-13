// ----- SCRIPT.JS FINAL WITH DASHBOARD & ADMIN ROUTING -----
document.addEventListener("DOMContentLoaded", () => {
  let userApproved = false;

  // ----- LOGIN FORM -----
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = document.getElementById("phone").value;
      const password = document.getElementById("password").value;
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, password }),
        });
        const data = await res.json();
        if (data.token) {
          localStorage.setItem("token", data.token);

          // decode role from JWT without adding new dependency
          const payload = JSON.parse(atob(data.token.split(".")[1]));
          if (payload.role === "admin") {
            window.location.href = "/admin.html"; // admin dashboard
          } else {
            window.location.href = "/dashboard.html"; // normal writer
          }
        } else {
          document.getElementById("loginMessage").innerText = data.message;
        }
      } catch (err) {
        console.error("Login error:", err);
        document.getElementById("loginMessage").innerText =
          "Something went wrong. Try again.";
      }
    });
  }

  // ----- REGISTER FORM -----
  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("name").value;
      const phone = document.getElementById("phone").value;
      const password = document.getElementById("password").value;
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone, password }),
        });
        const data = await res.json();
        if (res.ok) {
          alert("Account created successfully! Please login.");
          window.location.href = "/login.html";
        } else {
          document.getElementById("registerMessage").innerText = data.message;
        }
      } catch (err) {
        console.error("Registration error:", err);
        document.getElementById("registerMessage").innerText =
          "Registration failed.";
      }
    });
  }

  // ----- CHECK USER APPROVAL -----
  async function checkUserApproval() {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await fetch("/api/users/me", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await res.json();
      userApproved = data.approved || false;
    } catch (err) {
      console.error("Approval check failed", err);
    }
  }

  // ----- MPESA MODAL -----
  function openBiddingModal() {
    let modal = document.getElementById("biddingModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "biddingModal";
      modal.innerHTML = `
<div style="
position:fixed;
top:0;
left:0;
width:100%;
height:100%;
background:rgba(0,0,0,0.6);
display:flex;
align-items:center;
justify-content:center;
z-index:9999;
">
<div style="
background:white;
padding:25px;
border-radius:8px;
width:320px;
text-align:center;
">
<h3>Unlock Bidding</h3>
<p>
Send <b>Ksh 200</b> to
<br>
Buy Goods Till Number: <b>4350752(CLIFFORD MWANGI)</b>
</p>
<input
id="mpesaMessage"
placeholder="Paste MPESA message"
style="width:100%; padding:8px; margin-top:10px"
/>
<button id="submitMpesa"
style="margin-top:15px"
>
Submit
</button>
<br><br>
<button id="closeModal">Cancel</button>
</div>
</div>
`;
      document.body.appendChild(modal);
      document
        .getElementById("closeModal")
        .addEventListener("click", () => modal.remove());
      document
        .getElementById("submitMpesa")
        .addEventListener("click", submitPaymentRequest);
    }
  }

  // ----- SEND PAYMENT REQUEST -----
  async function submitPaymentRequest() {
    const message = document.getElementById("mpesaMessage").value;
    const token = localStorage.getItem("token");
    if (!message) {
      alert("Please paste MPESA message");
      return;
    }
    try {
      const res = await fetch("/api/payments/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ mpesaMessage: message }),
      });
      const data = await res.json();
      alert(data.message || "Payment submitted. Await approval.");
      document.getElementById("biddingModal").remove();
    } catch (err) {
      console.error(err);
      alert("Payment submission failed.");
    }
  }

  // ----- TRACK UNLOCKED JOBS LOCALLY -----
  let unlockedJobs = JSON.parse(localStorage.getItem("unlockedJobs") || "[]");

  // ----- DASHBOARD JOBS -----
  async function loadJobs(sortBy = null) {
    const jobsDiv = document.getElementById("jobs");
    if (!jobsDiv) return;
    const token = localStorage.getItem("token");
    if (!token) return (window.location.href = "/login.html");
    try {
      const res = await fetch("/api/jobs/titles", {
        headers: { Authorization: "Bearer " + token },
      });
      let jobs = await res.json();
      unlockedJobs = JSON.parse(localStorage.getItem("unlockedJobs") || "[]");
      jobs = jobs.map((job) => ({
        ...job,
        unlocked: unlockedJobs.includes(job._id),
      }));

      // ----- SORTING -----
      if (sortBy === "price") jobs.sort((a, b) => a.price - b.price);
      else if (sortBy === "batch")
        jobs.sort((a, b) => (a.batch || "").localeCompare(b.batch || ""));
      else if (sortBy === "availability")
        jobs.sort((a, b) => a.taken - b.taken);

      jobsDiv.innerHTML = "";
      if (!jobs.length) {
        jobsDiv.innerHTML = "<p>No available jobs right now.</p>";
        return;
      }

      jobs.forEach((job) => {
        const jobElement = document.createElement("div");
        jobElement.classList.add("job-card");
        const statusText = job.taken
          ? "Taken"
          : job.unlocked
            ? "Unlocked"
            : "Available";
        const badgeColor = job.taken ? "red" : job.unlocked ? "green" : "blue";

        let actionButton = "";
        if (!userApproved) {
          actionButton = `<button class="bidBtn">Start Bidding</button>`;
        } else {
          actionButton = `<button class="unlockBtn" data-id="${job._id}" ${
            job.taken || job.unlocked ? "disabled" : ""
          }>${job.unlocked ? "Unlocked" : "Unlock Job"}</button>`;
        }

        jobElement.innerHTML = `
<h3>${job.title}</h3>
<p>Price: Kshs ${job.price}</p>
<p>Pages: ${job.pages || "N/A"}</p>
<p>Status:
<span class="status-badge" style="color:${badgeColor}; font-weight:600">${statusText}</span>
</p>
${actionButton}
<hr>
`;
        jobsDiv.appendChild(jobElement);
      });

      // ----- BUTTON EVENTS -----
      document.querySelectorAll(".bidBtn").forEach((btn) => {
        btn.addEventListener("click", openBiddingModal);
      });
      document.querySelectorAll(".unlockBtn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const jobId = btn.getAttribute("data-id");
          try {
            const res = await fetch("/api/jobs/unlock/manual", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + token,
              },
              body: JSON.stringify({ jobIds: [jobId] }),
            });
            const data = await res.json();
            if (data.success) {
              unlockedJobs = JSON.parse(
                localStorage.getItem("unlockedJobs") || "[]",
              );
              if (!unlockedJobs.includes(jobId)) {
                unlockedJobs.push(jobId);
                localStorage.setItem(
                  "unlockedJobs",
                  JSON.stringify(unlockedJobs),
                );
              }
              loadJobs(document.getElementById("sortJobs")?.value || null);
            } else {
              alert(data.message);
            }
          } catch (err) {
            console.error("Unlock error:", err);
            alert("Failed to unlock job.");
          }
        });
      });
    } catch (err) {
      console.error("Error loading jobs:", err);
      jobsDiv.innerHTML = "<p>Failed to load jobs.</p>";
    }
  }

  // ----- DASHBOARD INIT -----
  if (window.location.pathname.endsWith("/dashboard.html")) {
    (async () => {
      await checkUserApproval();
      const jobsContainer = document.querySelector(".dashboard-container");

      const sortDiv = document.createElement("div");
      sortDiv.classList.add("sort-controls");
      sortDiv.innerHTML = `
<label>Sort by:</label>
<select id="sortJobs">
<option value="">Default</option>
<option value="price">Price</option>
<option value="batch">Batch</option>
<option value="availability">Availability</option>
</select>
`;
      jobsContainer.prepend(sortDiv);
      document
        .getElementById("sortJobs")
        .addEventListener("change", (e) => loadJobs(e.target.value));
      loadJobs();
    })();
  }

  // ----- LOGOUT -----
  const logoutButton = document.getElementById("logoutBtn");
  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      localStorage.removeItem("token");
      window.location.href = "/login.html";
    });
  }

  // ----- TUTORIAL POPUP -----
  if (window.location.pathname.endsWith("/dashboard.html")) {
    const seenTutorial = localStorage.getItem("seenTutorial");
    if (!seenTutorial) {
      alert(`Welcome!
1. Browse available jobs
2. Unlock jobs after approval
3. Complete and submit work
4. Get paid after completing 10 jobs
To start bidding send KSH 200 to Buy Goods
TILL NUMBER 4350752
Then paste your MPESA message.`);
      localStorage.setItem("seenTutorial", "true");
    }
  }

  // ----- AUTO REFRESH APPROVAL STATUS -----
  if (window.location.pathname.endsWith("/dashboard.html")) {
    setInterval(async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const res = await fetch("/api/payments/status", {
          headers: { Authorization: "Bearer " + token },
        });

        const data = await res.json();

        // if approval status changed
        if (data.approved !== userApproved) {
          userApproved = data.approved;

          // reload jobs so buttons change from Start Bidding -> Unlock
          loadJobs(document.getElementById("sortJobs")?.value || null);
        }
      } catch (err) {
        console.error("Auto approval refresh failed:", err);
      }
    }, 4000); // every 4 seconds
  }
});
