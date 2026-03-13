document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) window.location.href = "/login.html";

  const jobsDiv = document.getElementById("myJobs");

  /* ---------------- MODAL CREATION ---------------- */

  const modal = document.createElement("div");
  modal.id = "jobModal";
  modal.style.display = "none";
  modal.style.position = "fixed";
  modal.style.top = "0";
  modal.style.left = "0";
  modal.style.width = "100%";
  modal.style.height = "100%";
  modal.style.background = "rgba(0,0,0,0.6)";
  modal.style.justifyContent = "center";
  modal.style.alignItems = "center";
  modal.style.zIndex = "1000";

  modal.innerHTML = `
    <div style="
      background:white;
      padding:30px;
      border-radius:14px;
      max-width:650px;
      width:92%;
      max-height:85vh;
      overflow:auto;
      position:relative;
      box-shadow:0 15px 40px rgba(0,0,0,0.2);
      font-family:Arial,sans-serif;
    ">
      <button id="closeModal" style="
        position:absolute;
        right:15px;
        top:12px;
        border:none;
        background:#eee;
        width:32px;
        height:32px;
        border-radius:50%;
        font-size:16px;
        cursor:pointer;
      ">✖</button>
      <div id="modalContent"></div>
    </div>
  `;
  document.body.appendChild(modal);

  function openModal(contentHTML) {
    document.getElementById("modalContent").innerHTML = contentHTML;
    modal.style.display = "flex";
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "closeModal" || e.target.id === "jobModal") {
      modal.style.display = "none";
    }
  });

  /* ---------------- LOAD JOBS ---------------- */

  async function loadMyJobs(filter = "") {
    jobsDiv.innerHTML = "Loading jobs...";

    try {
      const res = await fetch("/api/jobs/my-jobs", {
        headers: { Authorization: "Bearer " + token },
      });
      let jobs = await res.json();

      if (filter) {
        jobs = jobs.filter((job) => {
          if (filter === "pending") return !job.completed;
          if (filter === "completed") return job.completed;
        });
      }

      /* ---------------- PROGRESS ---------------- */
      const totalBatch = jobs.length;
      const completed = jobs.filter((j) => j.completed).length;
      const percent = totalBatch ? (completed / totalBatch) * 100 : 0;

      document.getElementById("batchProgress").innerHTML = `
        <div style="margin-bottom:6px;font-weight:600">
          ${completed} / ${totalBatch} jobs completed
        </div>
        <div style="width:100%;height:10px;background:#eee;border-radius:10px;overflow:hidden">
          <div style="width:${percent}%;height:100%;background:#16a34a;transition:0.4s"></div>
        </div>
      `;

      /* -------- BATCH COMPLETE -------- */
      const progressSection = document.querySelector(".progress-section");
      const oldMessage = progressSection.querySelector(".batch-complete");
      if (oldMessage) oldMessage.remove();

      if (totalBatch > 0 && completed === totalBatch) {
        const message = document.createElement("div");
        message.classList.add("batch-complete");
        message.innerHTML = `
          <h3>🎉 Batch completed!</h3>
          <p>You can now request payment.</p>
          <button id="requestPaymentBtn"
            style="background:#2563eb;color:white;border:none;padding:8px 14px;border-radius:6px;cursor:pointer">
            Request Payment
          </button>
        `;
        progressSection.appendChild(message);

        document
          .getElementById("requestPaymentBtn")
          .addEventListener("click", () => {
            openModal(`
            <h2>Request Payment</h2>
            <p>Paste your MPESA number and job IDs below.</p>
            <textarea id="paymentText"
              style="width:100%;height:120px;margin-top:10px;"></textarea>
            <button id="sendPayment"
              style="margin-top:10px;padding:8px 14px;background:#16a34a;color:white;border:none;border-radius:6px">
              Send Request
            </button>
          `);
            document
              .getElementById("sendPayment")
              .addEventListener("click", () => {
                const text = document.getElementById("paymentText").value;
                if (!text) {
                  alert("Please enter payment details.");
                  return;
                }
                console.log("Payment request:", text);
                alert("Payment request sent to admin.");
                modal.style.display = "none";
              });
          });
      }

      /* -------- DISPLAY JOBS -------- */
      jobsDiv.innerHTML = "";
      if (!jobs.length) {
        jobsDiv.innerHTML = "<p>No jobs found.</p>";
        return;
      }

      jobs.forEach((job) => {
        const card = document.createElement("div");
        card.classList.add("job-card");
        card.style.padding = "15px";
        card.style.border = "1px solid #eee";
        card.style.borderRadius = "10px";
        card.style.marginBottom = "15px";
        card.style.boxShadow = "0 3px 8px rgba(0,0,0,0.05)";

        const status = job.completed ? "Completed" : "Pending";
        const badgeColor = job.completed ? "green" : "orange";

        card.innerHTML = `
          <h3>${job.title}</h3>
          <p>Price: Kshs ${job.price}</p>
          <p>Pages: ${job.pages || "N/A"}</p>
          <p>Status:
            <span style="color:${badgeColor};font-weight:600">
              ${status}
            </span>
          </p>
          <button class="detailsBtn" data-id="${job._id}"
            style="background:#2563eb;color:white;border:none;padding:8px 14px;border-radius:6px;cursor:pointer;margin-right:6px">
            View Details
          </button>
          ${
            !job.completed
              ? `<button class="submitBtn" data-id="${job._id}"
            style="background:#16a34a;color:white;border:none;padding:8px 14px;border-radius:6px;cursor:pointer">
            Submit Job
          </button>`
              : ""
          }
          <hr>
        `;
        jobsDiv.appendChild(card);
      });

      /* -------- VIEW DETAILS -------- */
      document.querySelectorAll(".detailsBtn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const jobId = btn.dataset.id;
          const job = jobs.find((j) => j._id === jobId);
          openModal(`
            <h2>${job.title}</h2>
            <p><b>Job ID:</b> ${job._id}</p>
            <p><b>Price:</b> Kshs ${job.price}</p>
            <p><b>Pages:</b> ${job.pages || "N/A"}</p>
            <h3 style="margin-top:15px">Instructions</h3>
            <div style="background:#f4f4f4;padding:12px;border-radius:8px;white-space:pre-wrap">
              ${job.details || "No instructions provided"}
            </div>
          `);
        });
      });

      /* -------- SUBMIT JOB -------- */
      document.querySelectorAll(".submitBtn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const jobId = btn.dataset.id;
          openModal(`
            <h2>Submit Job</h2>
            <p>Paste your work or upload a file.</p>
            <textarea id="submissionText"
              style="width:100%;height:120px;margin-top:10px;"></textarea>
            <p style="margin-top:10px">or upload file:</p>
            <input type="file" id="submissionFile">
            <button id="sendSubmission"
              style="margin-top:10px;padding:8px 14px;background:#16a34a;color:white;border:none;border-radius:6px">
              Submit Job
            </button>
          `);
          document
            .getElementById("sendSubmission")
            .addEventListener("click", async () => {
              const text = document.getElementById("submissionText").value;
              const file = document.getElementById("submissionFile").files[0];
              if (!text && !file) {
                alert("Provide text or upload file.");
                return;
              }
              try {
                const formData = new FormData();
                formData.append("text", text);
                if (file) formData.append("file", file);
                const res = await fetch(`/api/jobs/submit/${jobId}`, {
                  method: "POST",
                  headers: { Authorization: "Bearer " + token },
                  body: formData,
                });
                const data = await res.json();
                alert(data.message || "Job submitted.");
                modal.style.display = "none";
                loadMyJobs(
                  document.getElementById("filterStatus")?.value || "",
                );
              } catch (err) {
                console.error(err);
                alert("Submission failed.");
              }
            });
        });
      });
    } catch (err) {
      console.error(err);
      jobsDiv.innerHTML = "<p>Failed to load jobs.</p>";
    }
  }

  /* -------- FILTER -------- */
  const filterSelect = document.getElementById("filterStatus");
  filterSelect?.addEventListener("change", (e) => loadMyJobs(e.target.value));

  /* -------- LOGOUT -------- */
  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    localStorage.removeItem("token");
    window.location.href = "/login.html";
  });

  loadMyJobs();
});
