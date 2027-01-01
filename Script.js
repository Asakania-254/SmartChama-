
// SMARTCHAMA SUPABASE CONNECTION

const SMARTCHAMA_SUPABASE_URL =
  "https://wuzhoxyixbualkadolza.supabase.co";

const SMARTCHAMA_SUPABASE_KEY =
  "sb_publishable_bIRH-ccOk0hdgxq1K9V9eA_9N2y1hpi";

const smartChamaDB = window.supabase.createClient(
  SMARTCHAMA_SUPABASE_URL,
  SMARTCHAMA_SUPABASE_KEY
);

console.log("SmartChama database connection initialized!");

// SMARTCHAMA LOCAL STORAGE

function saveSmartChamaData() {
  localStorage.setItem(
    "smartChamaMembers",
    JSON.stringify(smartChamaMembers)
  );

  localStorage.setItem(
    "smartChamaLoans",
    JSON.stringify(smartChamaLoans)
  );

  localStorage.setItem(
    "smartChamaRepayments",
    JSON.stringify(smartChamaRepayments)
  );

  localStorage.setItem(
    "smartChamaRecords",
    JSON.stringify(window.smartChamaRecords || [])
  );
}
function showSection(sectionId) {
const sections = [
  "home",
  "login",
  "register",
  "dashboard",
  "contribute",
  "loan",
  "transactions",
  "treasurer",
  "members",
  "secretary",
  "reports"
];

  sections.forEach(function (id) {
    const section = document.getElementById(id);

    if (section) {
      section.classList.add("hidden");
    }
  });

  const target = document.getElementById(sectionId);
  if (target) {
    target.classList.remove("hidden");
  }
  // Highlight the active bottom navigation button
document.querySelectorAll(".smartchama-bottom-nav button")
  .forEach(function(button) {
    button.classList.remove("active");
  });

const activeButton = document.querySelector(
  '.smartchama-bottom-nav button[data-section="' + sectionId + '"]'
);

if (activeButton) {
  activeButton.classList.add("active");
}

} // End of ShowSection

function logoutDemo() {
  showSection("home");
}

document.getElementById("loginForm").addEventListener(
  "submit", function (event) {
    event.preventDefault();

    document.getElementById("loginMessage").textContent =
      "Login screen ready. Secure authentication will be connected next.";
  }
);

document.getElementById("loginForm").addEventListener(
  "submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("loginMessage");
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    message.textContent = "Signing in...";

    try {
      const { data, error } =
        await smartChamaDB.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) throw error;

      const { data: member, error: memberError } =
        await smartChamaDB
          .from("group_members")
          .select("id, group_id, full_name, role, status")
          .eq("user_id", data.user.id)
          .eq("status", "Active")
          .maybeSingle();

      if (memberError) throw memberError;

      if (!member) {
        message.textContent =
          "Your account has no active SmartChama membership. Contact the Admin.";
        return;
      }

      window.smartChamaCurrentUser = member;
      
console.log("SMARTCHAMA CURRENT USER:", window.smartChamaCurrentUser);
console.log("ADMIN MEMBER ID:", window.smartChamaCurrentUser.id);
      
      // Display logged-in member details
const nameDisplay = document.getElementById("memberName");

if (nameDisplay) {
  nameDisplay.textContent = member.full_name + " 👋";
}
      // Load announcements for the logged-in member
loadMemberAnnouncements();
      loadMemberContributionData();

// Display member role if the dashboard has this element
const roleDisplay = document.getElementById("memberRoleDisplay");

if (roleDisplay) {
  roleDisplay.textContent = member.role;
}

      message.textContent = "Login successful! Welcome.";

      showSection("dashboard");

    } catch (error) {
      message.textContent = "Login failed: " + error.message;
    }
  }
);


document.getElementById("registerForm").addEventListener(
  "submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("registerMessage");

    const name = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;

    if (!name || !phone || !email || !password) {
      message.textContent = "Please fill in all required fields.";
      return;
    }

    if (password.length < 8) {
      message.textContent =
        "Your password must have at least 8 characters.";
      return;
    }

    message.textContent = "Creating your account...";

    try {
      const { data, error } =
        await smartChamaDB.auth.signUp({
          email: email,
          password: password,
          options: {
            data: {
              full_name: name,
              phone: phone
            }
          }
        });

      if (error) throw error;

      if (data.session) {
        const { error: profileError } =
          await smartChamaDB.from("profiles").insert({
            id: data.user.id,
            full_name: name,
            phone: phone
          });

        if (profileError) {
          message.textContent =
            "Account created, but profile saving needs attention: " +
            profileError.message;
          return;
        }

        message.textContent =
          "Account created and profile saved! Ask your Chama Admin to add you as a member.";
      } else {
        message.textContent =
          "Account created! Check your email if confirmation is required. Ask your Chama Admin to add you as a member.";
      }

      document.getElementById("registerForm").reset();

    } catch (error) {
      message.textContent = "Registration failed: " + error.message;
    }
  }
);


/* SMARTCHAMA CONTRIBUTION DEMO */

let demoSavings = 13000;

const contributionForm =
  document.getElementById("contributionForm");

const paymentMethod =
  document.getElementById("paymentMethod");

const mpesaInfo =
  document.getElementById("mpesaInfo");

if (paymentMethod && mpesaInfo) {
  paymentMethod.addEventListener("change", function () {
    if (paymentMethod.value === "M-Pesa") {
      mpesaInfo.style.display = "block";
    } else {
      mpesaInfo.style.display = "none";
    }
  });
}


if (contributionForm) {
  contributionForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const currentUser = window.smartChamaCurrentUser;

    if (!currentUser) {
      alert("Please log in first.");
      return;
    }

    const amount = Number(
      document.getElementById("contributionAmount").value
    );

    const type =
      document.getElementById("contributionType").value;

    const method =
      document.getElementById("paymentMethod").value;

    const phone =
      document.getElementById("mpesaPhone").value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid contribution amount.");
      return;
    }

    if (method === "M-Pesa" &&
        !/^(\+?254|0)7\d{8}$/.test(phone)) {
      alert("Enter a valid Kenyan M-Pesa mobile number.");
      return;
    }

    const status =
      method === "M-Pesa" ? "Unverified" : "Pending";

    const submitButton =
      contributionForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    submitButton.textContent = "Saving contribution...";

    try {
      // SAVE CONTRIBUTION TO SUPABASE
      const { error } = await smartChamaDB
        .from("contributions")
        .insert({
          group_id: currentUser.group_id,
          member_id: currentUser.id,
          amount: amount,
          contribution_type: type,
          payment_method: method,
          reference: null,
          status: status
        });

      if (error) throw error;

      // SAVE LOCAL TREASURER DISPLAY RECORD
      if (!window.smartChamaRecords) {
        window.smartChamaRecords = [];
      }

      window.smartChamaRecords.push({
        id: Date.now(),
        amount: amount,
        type: type,
        method: method,
        phone: method === "M-Pesa" ? phone : "",
        status: status,
        member: currentUser.full_name
      });

      saveSmartChamaData();

      // DISPLAY CONTRIBUTION HISTORY
      const history =
        document.getElementById("contributionHistory");

      if (history) {
        const emptyMessage = history.querySelector("p");

        if (emptyMessage) {
          history.innerHTML = "";
        }

        const record = document.createElement("div");
        record.className = "contribution-record";

        const title = document.createElement("strong");
        title.textContent = type;

        const amountText = document.createElement("p");
        amountText.textContent =
          "Amount: KES " + amount.toLocaleString("en-KE");

        const methodText = document.createElement("p");
        methodText.textContent = "Method: " + method;

        const statusText = document.createElement("p");
        statusText.textContent =
          "Status: " +
          (status === "Unverified"
            ? "Demo record — payment unverified"
            : "Pending Treasurer verification");

        record.append(
          title,
          amountText,
          methodText,
          statusText
        );

        history.prepend(record);
      }

      // REFRESH REPORTS
      renderSmartChamaReports();

      contributionForm.reset();

      if (mpesaInfo) {
        mpesaInfo.style.display = "block";
      }

      alert(
        "Contribution saved successfully! Status: " + status
      );

    } catch (error) {
      alert("Could not save contribution: " + error.message);

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Record Demo Contribution";
    }
  });
}


/* SMARTCHAMA TREASURER DEMO */

async function renderTreasurerDashboard() {
  const currentUser = window.smartChamaCurrentUser;
  const container = document.getElementById("treasurerRecords");

  if (!container || !currentUser) return;

  container.textContent = "Loading contribution records...";

  try {
    // GET CONTRIBUTIONS FROM SUPABASE
    const { data: records, error } = await smartChamaDB
      .from("contributions")
      .select("*")
      .eq("group_id", currentUser.group_id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // GET MEMBER NAMES
    const memberIds = [...new Set(
      (records || []).map(item => item.member_id)
    )];

    let members = [];

    if (memberIds.length > 0) {
      const { data, error: memberError } = await smartChamaDB
        .from("group_members")
        .select("id, full_name")
        .in("id", memberIds);

      if (memberError) throw memberError;
      members = data || [];
    }

    container.innerHTML = "";

    let approvedTotal = 0;
    let pendingCount = 0;
    let approvedCount = 0;

    (records || []).forEach(function(item) {
      const member = members.find(
        person => person.id === item.member_id
      );

      const memberName = member
        ? member.full_name
        : "Chama Member";

      const type = item.contribution_type || "Contribution";

      if (item.status === "Approved") {
        approvedTotal += Number(item.amount);
        approvedCount++;
      }

      if (
        item.status === "Pending" ||
        item.status === "Unverified"
      ) {
        pendingCount++;
      }

      const card = document.createElement("div");
      card.className = "treasurer-record";

      const heading = document.createElement("strong");
      heading.textContent = memberName + " — " + type;

      const amount = document.createElement("p");
      amount.textContent =
        "Amount: KES " +
        Number(item.amount).toLocaleString("en-KE");

      const method = document.createElement("p");
      method.textContent =
        "Method: " + (item.payment_method || "Not specified");

      const status = document.createElement("p");
      status.className = "record-status";
      status.textContent = "Status: " + item.status;

      card.append(heading, amount, method, status);

      // M-PESA MUST BE VERIFIED FIRST
      if (item.status === "Unverified") {
        const note = document.createElement("p");
        note.textContent =
          "M-Pesa demo entry. Payment must be verified before approval.";
        card.appendChild(note);
      }

      // APPROVE OR REJECT PENDING MANUAL CONTRIBUTIONS
      if (item.status === "Pending") {

        const approveButton = document.createElement("button");
        approveButton.type = "button";
        approveButton.textContent = "Approve Contribution";

        approveButton.addEventListener("click", async function() {
          approveButton.disabled = true;
          approveButton.textContent = "Approving...";

          try {
            const { error } = await smartChamaDB
              .from("contributions")
              .update({ status: "Approved" })
              .eq("id", item.id)
              .eq("group_id", currentUser.group_id);

            if (error) throw error;

            alert("Contribution approved successfully.");
            await renderTreasurerDashboard();
            renderSmartChamaReports();

          } catch (error) {
            alert("Could not approve contribution: " + error.message);
            approveButton.disabled = false;
            approveButton.textContent = "Approve Contribution";
          }
        });

        const rejectButton = document.createElement("button");
        rejectButton.type = "button";
        rejectButton.className = "reject-btn";
        rejectButton.textContent = "Reject";

        rejectButton.addEventListener("click", async function() {
          rejectButton.disabled = true;

          try {
            const { error } = await smartChamaDB
              .from("contributions")
              .update({ status: "Rejected" })
              .eq("id", item.id)
              .eq("group_id", currentUser.group_id);

            if (error) throw error;

            alert("Contribution rejected.");
            await renderTreasurerDashboard();
            renderSmartChamaReports();

          } catch (error) {
            alert("Could not reject contribution: " + error.message);
            rejectButton.disabled = false;
          }
        });

        card.append(approveButton, rejectButton);
      }

      container.appendChild(card);
    });

    if (!records || records.length === 0) {
      container.textContent = "No contribution records yet.";
    }

    document.getElementById("treasurerTotal").textContent =
      "KES " + approvedTotal.toLocaleString("en-KE");

    document.getElementById("treasurerPending").textContent =
      pendingCount;

    document.getElementById("treasurerApproved").textContent =
      approvedCount;

  } catch (error) {
    container.textContent =
      "Could not load contributions: " + error.message;
  }
}


// Refresh the treasurer view whenever its section is opened.

/* SMARTCHAMA MEMBER MANAGEMENT DEMO */

let smartChamaMembers = [];



async function renderMembers() {
  const list = document.getElementById("memberList");
  const total = document.getElementById("totalMembers");
  const active = document.getElementById("activeMembers");
  const search = document.getElementById("memberSearch");

  if (!list || !total || !active) return;

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) {
    list.textContent = "Please log in first.";
    return;
  }

  list.textContent = "Loading members...";

  try {
    const { data: members, error } = await smartChamaDB
      .from("group_members")
      .select("id, full_name, phone, role, status")
      .eq("group_id", currentUser.group_id)
      .order("joined_at", { ascending: true });

    if (error) throw error;

    const { data: contributions, error: contributionError } =
      await smartChamaDB
        .from("contributions")
        .select("member_id, amount")
        .eq("group_id", currentUser.group_id)
        .eq("status", "Approved");

    if (contributionError) throw contributionError;

    const savingsByMember = {};

    contributions.forEach(function(item) {
      const id = item.member_id;

      savingsByMember[id] =
        (savingsByMember[id] || 0) + Number(item.amount);
    });

    const searchText = search
      ? search.value.toLowerCase().trim()
      : "";

    const filteredMembers = members.filter(function(member) {
      return (member.full_name || "").toLowerCase()
          .includes(searchText) ||
        (member.phone || "").includes(searchText);
    });

    total.textContent = members.length;

    active.textContent = members.filter(
      member => member.status === "Active"
    ).length;

    list.innerHTML = "";

    if (filteredMembers.length === 0) {
      list.textContent = "No matching members found.";
      return;
    }

    filteredMembers.forEach(function(member) {
      const card = document.createElement("div");
      card.className = "member-card";

      const name = document.createElement("h4");
      name.textContent = member.full_name;

      const phone = document.createElement("p");
      phone.textContent = "Phone: " + (member.phone || "Not provided");

      const role = document.createElement("p");
      role.textContent = "Role: " + member.role;

      const savings = document.createElement("p");
      savings.textContent =
        "Savings: KES " +
        (savingsByMember[member.id] || 0).toLocaleString("en-KE");

      const status = document.createElement("p");
      status.className = "member-active";
      status.textContent = "Status: " + member.status;

      card.append(name, phone, role, savings, status);

      // Edit Member button
      if (currentUser.role === "Admin") {
        const editButton = document.createElement("button");
        editButton.textContent = "Edit Member";
        editButton.className = "contribution-btn";

        editButton.addEventListener("click", async function() {
          const newName = prompt("Enter member's full name:", member.full_name);

          if (newName === null) return;

          if (!newName.trim()) {
            alert("Name cannot be empty.");
            return;
          }

          const newPhone = prompt(
            "Enter member's phone number:",
            member.phone || ""
          );

          if (newPhone === null) return;

          if (!/^(\+?254|0)7\d{8}$/.test(newPhone.trim())) {
            alert("Enter a valid Kenyan mobile number.");
            return;
          }

          const newRole = prompt(
            "Enter role: Member, Treasurer, Secretary, Chairperson",
            member.role
          );

          if (newRole === null) return;

          const allowedRoles = [
            "Member",
            "Treasurer",
            "Secretary",
            "Chairperson"
          ];

          if (!allowedRoles.includes(newRole.trim())) {
            alert("Please enter a valid member role.");
            return;
          }

          try {
            const { error: updateError } = await smartChamaDB
              .from("group_members")
              .update({
                full_name: newName.trim(),
                phone: newPhone.trim(),
                role: newRole.trim()
              })
              .eq("id", member.id)
              .eq("group_id", currentUser.group_id);

            if (updateError) throw updateError;

            alert("Member updated successfully!");

            await renderMembers();
            renderSmartChamaReports();

          } catch (error) {
            console.error("Member update failed:", error);
            alert("Could not update member: " + error.message);
          }
        });

        card.appendChild(editButton);
        
        // Deactivate or Reactivate Member
        const statusButton = document.createElement("button");

        statusButton.type = "button";
        statusButton.textContent =
          member.status === "Active"
            ? "Deactivate Member"
            : "Reactivate Member";

        statusButton.className = "contribution-btn";

        statusButton.addEventListener("click", async function() {

          const newStatus =
            member.status === "Active" ? "Inactive" : "Active";

          const confirmed = confirm(
            "Are you sure you want to " +
            (newStatus === "Inactive" ? "deactivate " : "reactivate ") +
            member.full_name + "?"
          );

          if (!confirmed) return;

          try {
            const { error } = await smartChamaDB
              .from("group_members")
              .update({ status: newStatus })
              .eq("id", member.id)
              .eq("group_id", currentUser.group_id);

            if (error) throw error;

            alert("Member status updated successfully!");

            await renderMembers();
            renderSmartChamaReports();

          } catch (error) {
            console.error("Member status update failed:", error);
            alert("Could not update status: " + error.message);
          }
        });

        card.appendChild(statusButton);

      }

      list.appendChild(card);
    });

  } catch (error) {
    console.error("Loading members failed:", error);
    list.textContent = "Could not load members: " + error.message;
  }
}

const memberSearch = document.getElementById("memberSearch");

if (memberSearch) {
  memberSearch.addEventListener("input", function() {
    renderMembers();
  });
}

const memberForm = document.getElementById("memberForm");


if (memberForm) {
  memberForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const currentUser = window.smartChamaCurrentUser;

    if (!currentUser) {
      alert("Please log in first.");
      return;
    }

    if (currentUser.role !== "Admin") {
      alert("Only the Admin can register members.");
      return;
    }

    const name = document.getElementById("memberFullName").value.trim();
    const phone = document.getElementById("memberPhone").value.trim();
    const role = document.getElementById("memberRole").value;

    if (!name) {
      alert("Please enter the member's name.");
      return;
    }

    if (!/^(\+?254|0)7\d{8}$/.test(phone)) {
      alert("Enter a valid Kenyan mobile number.");
      return;
    }

    try {
      // Check for duplicate phone number
      const { data: existingMember, error: checkError } =
        await smartChamaDB
          .from("group_members")
          .select("id")
          .eq("group_id", currentUser.group_id)
          .eq("phone", phone)
          .maybeSingle();

      if (checkError) throw checkError;

      if (existingMember) {
        alert("This phone number is already registered.");
        return;
      }

      // Save member in Supabase
      const { error } = await smartChamaDB
        .from("group_members")
        .insert({
          group_id: currentUser.group_id,
          full_name: name,
          phone: phone,
          role: role,
          status: "Active"
        });

      if (error) throw error;

      memberForm.reset();

      await renderMembers();
      renderSmartChamaReports();

      alert("Member registered successfully in Supabase!");

    } catch (error) {
      console.error("Member registration error:", error);
      alert("Could not register member: " + error.message);
    }
  });
}


/* SMARTCHAMA REPORTS AND ANALYTICS */
function renderSmartChamaReports() {
  const records = window.smartChamaRecords || [];

  const loans = typeof smartChamaLoans !== "undefined"
    ? smartChamaLoans
    : [];

  const members = typeof smartChamaMembers !== "undefined"
    ? smartChamaMembers
    : [];

  const approvedContributions = records.filter(
    item => item.status === "Approved"
  );

  const pendingContributions = records.filter(
    item => item.status === "Pending" ||
            item.status === "Unverified"
  );
  // Calculate total approved contributions
const contributionTotal = approvedContributions.reduce(
  (total, item) => total + item.amount, 0
);
// Count approved and fully repaid loans
const approvedLoans = loans.filter(loan =>
  loan.status === "Approved" || loan.status === "Paid"
);

const pendingLoans = loans.filter(loan =>
  loan.status === "Pending"
);

// Total loans issued
const loanTotal = approvedLoans.reduce(
  (total, loan) => total + loan.amount, 0
);

// Total outstanding balance
const outstandingTotal = approvedLoans.reduce(
  (total, loan) => total + (loan.outstanding || 0), 0
);

// Fully repaid loans
const paidLoans = loans.filter(
  loan => loan.status === "Paid"
);

// Verified repayments
const verifiedRepayments = smartChamaRepayments.filter(
  item => item.status === "Approved"
);

const repaymentTotal = verifiedRepayments.reduce(
  (total, item) => total + item.amount, 0
);

// Pending repayments
const pendingRepayments = smartChamaRepayments.filter(
  item => item.status === "Pending"
);

  const now = new Date();

  const monthlyTotal = approvedContributions.reduce(
    function(total, item) {
      const recordDate = new Date(item.id);

      if (
        recordDate.getMonth() === now.getMonth() &&
        recordDate.getFullYear() === now.getFullYear()
      ) {
        return total + item.amount;
      }

      return total;
    }, 0
  );

  function formatKES(amount) {
    return "KES " + amount.toLocaleString("en-KE");
  }

  const reportContributions = document.getElementById("reportContributions");

if (reportContributions) {
  reportContributions.textContent = formatKES(contributionTotal);
}

  document.getElementById("reportLoans").textContent =
    formatKES(loanTotal);

  document.getElementById("reportOutstanding").textContent =
    formatKES(outstandingTotal);

  document.getElementById("reportPendingContributions").textContent =
    pendingContributions.length;

  document.getElementById("reportPendingLoans").textContent =
    pendingLoans.length;

  document.getElementById("reportMembers").textContent =
    members.length;

  document.getElementById("monthlyContributions").textContent =
    formatKES(monthlyTotal);

  const overview = document.getElementById("financialOverview");

  overview.innerHTML = "";

  const reportLines = [
    "Approved contribution records: " + approvedContributions.length,
    "Pending contribution records: " + pendingContributions.length,
    "Approved loan applications: " + approvedLoans.length,
    "Pending loan applications: " + pendingLoans.length,
    "Registered members: " + members.length
  ];

  reportLines.forEach(function(line) {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    overview.appendChild(paragraph);
  });
  // Display verified repayments
const repaymentDisplay = document.getElementById("reportRepayments");

if (repaymentDisplay) {
  repaymentDisplay.textContent =
    "KES " + repaymentTotal.toLocaleString("en-KE");
}

// Display fully repaid loans
const paidLoansDisplay = document.getElementById("reportPaidLoans");

if (paidLoansDisplay) {
  paidLoansDisplay.textContent = paidLoans.length;
}

// Display pending repayments
const pendingRepaymentsDisplay = document.getElementById("reportPendingRepayments");

if (pendingRepaymentsDisplay) {
  pendingRepaymentsDisplay.textContent = pendingRepayments.length;
}
}
const originalShowSection = showSection;

showSection = function (sectionId) {
  originalShowSection(sectionId);
    if (sectionId === "home") {
    renderHomeSummary();
    }

  if (sectionId === "treasurer") {
    renderTreasurerDashboard();
    renderTreasurerLoans();
    renderTreasurerRepayments();
  }

  if (sectionId === "members") {
    renderMembers();
  }

  if (sectionId === "loan") {
  renderMyLoans();
  renderRepaymentOptions();
    renderRepaymentHistory();
  }

  if (sectionId === "reports") {
    renderSmartChamaReports();
  }
};

/* SMARTCHAMA LOAN MANAGEMENT DEMO */

// Store loan applications during this browser session
let smartChamaLoans = window.smartChamaLoans || [];
window.smartChamaLoans = smartChamaLoans;

// Find the loan form
const loanForm = document.getElementById("loanForm");


if (loanForm) {
  loanForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const currentUser = window.smartChamaCurrentUser;

    if (!currentUser) {
      alert("Please log in first.");
      return;
    }

    const amount = Number(
      document.getElementById("loanAmount").value
    );

    const period = Number(
      document.getElementById("loanPeriod").value
    );

    const reason = document.getElementById("loanReason").value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid loan amount.");
      return;
    }

    if (!reason) {
      alert("Please explain the reason for your loan.");
      return;
    }

    try {
      const { error } = await smartChamaDB
        .from("loans")
        .insert({
          group_id: currentUser.group_id,
          member_id: currentUser.id,
          amount: amount,
          outstanding: 0,
          period_months: period,
          reason: reason,
          status: "Pending"
        });

      if (error) throw error;

      loanForm.reset();

      await renderMyLoans();

      alert("Your loan application was submitted successfully!");

    } catch (error) {
      console.error("Loan submission error:", error);
      alert("Could not submit loan application: " + error.message);
    }
  });
}


/* DISPLAY MY LOAN APPLICATIONS */

async function renderMyLoans() {
  const container = document.getElementById("myLoanList");
  const applications = document.getElementById("myLoanApplications");

  if (!container) return;

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) {
    container.textContent = "Please log in to view your loans.";
    return;
  }

  try {
    const { data: loans, error } = await smartChamaDB
      .from("loans")
      .select("*")
      .eq("group_id", currentUser.group_id)
      .eq("member_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.innerHTML = "";

    if (applications) applications.innerHTML = "";

    if (!loans || loans.length === 0) {
      container.textContent = "No loan applications yet.";

      if (applications) {
        applications.textContent =
          "You have not submitted any loan applications.";
      }

      return;
    }

    loans.forEach(function(loan) {
      const card = document.createElement("div");
      card.className = "loan-record";

      card.innerHTML = `
        <p><strong>Loan Amount:</strong> KES ${Number(loan.amount).toLocaleString("en-KE")}</p>
        <p><strong>Repayment Period:</strong> ${loan.period_months || 0} month(s)</p>
        <p><strong>Reason:</strong> ${loan.reason || "Not provided"}</p>
        <p><strong>Outstanding:</strong> KES ${Number(loan.outstanding).toLocaleString("en-KE")}</p>
        <p><strong>Status:</strong> ${loan.status}</p>
      `;

      container.appendChild(card.cloneNode(true));

      if (applications) {
        applications.appendChild(card);
      }
    });

  } catch (error) {
    console.error("Loading loans error:", error);
    container.textContent = "Could not load your loan applications.";
  }
}


/* TREASURER LOAN MANAGEMENT */


async function renderTreasurerLoans() {
  const container = document.getElementById("treasurerLoanRecords");

  if (!container) return;

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) {
    container.textContent = "Please log in first.";
    return;
  }

  container.textContent = "Loading loan applications...";

  try {
    const { data: loans, error } = await smartChamaDB
      .from("loans")
      .select("*")
      .eq("group_id", currentUser.group_id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.innerHTML = "";

    if (!loans || loans.length === 0) {
      container.textContent = "No loan applications yet.";
      return;
    }

    const memberIds = [...new Set(loans.map(loan => loan.member_id))];

    const { data: members, error: memberError } = await smartChamaDB
      .from("group_members")
      .select("id, full_name")
      .in("id", memberIds);

    if (memberError) throw memberError;

    loans.forEach(function(loan) {
      const member = members.find(
        item => item.id === loan.member_id
      );

      const card = document.createElement("div");
      card.className = "loan-record";

      const heading = document.createElement("h4");
      heading.textContent =
        (member ? member.full_name : "Group Member") + " — Loan Request";

      const amount = document.createElement("p");
      amount.textContent =
        "Amount: KES " + Number(loan.amount).toLocaleString("en-KE");

      const period = document.createElement("p");
      period.textContent =
        "Repayment: " + (loan.period_months || 0) + " month(s)";

      const reason = document.createElement("p");
      reason.textContent = "Reason: " + (loan.reason || "Not provided");

      const status = document.createElement("p");
      status.textContent = "Status: " + loan.status;

      const outstanding = document.createElement("p");
      outstanding.textContent =
        "Outstanding: KES " +
        Number(loan.outstanding).toLocaleString("en-KE");

      card.append(heading, amount, period, reason, status, outstanding);

      if (loan.status === "Pending") {
        const approveButton = document.createElement("button");
        approveButton.type = "button";
        approveButton.textContent = "Approve Loan";

        approveButton.addEventListener("click", async function() {
          approveButton.disabled = true;

          try {
            const { error } = await smartChamaDB
              .from("loans")
              .update({
                status: "Approved",
                outstanding: Number(loan.amount)
              })
              .eq("id", loan.id)
              .eq("group_id", currentUser.group_id)
              .eq("status", "Pending");

            if (error) throw error;

            alert("Loan approved successfully!");

            await renderTreasurerLoans();
            await renderMyLoans();
            await renderRepaymentOptions();
            renderSmartChamaReports();

          } catch (error) {
            approveButton.disabled = false;
            console.error("Loan approval error:", error);
            alert("Could not approve loan: " + error.message);
          }
        });

        const rejectButton = document.createElement("button");
        rejectButton.type = "button";
        rejectButton.textContent = "Reject Loan";
        rejectButton.className = "reject-btn";

        rejectButton.addEventListener("click", async function() {
          rejectButton.disabled = true;

          try {
            const { error } = await smartChamaDB
              .from("loans")
              .update({ status: "Rejected" })
              .eq("id", loan.id)
              .eq("group_id", currentUser.group_id)
              .eq("status", "Pending");

            if (error) throw error;

            alert("Loan application rejected.");

            await renderTreasurerLoans();
            await renderMyLoans();
            renderSmartChamaReports();

          } catch (error) {
            rejectButton.disabled = false;
            console.error("Loan rejection error:", error);
            alert("Could not reject loan: " + error.message);
          }
        });

        card.append(approveButton, rejectButton);
      }

      container.appendChild(card);
    });

  } catch (error) {
    console.error("Loading Treasurer loans error:", error);
    container.textContent =
      "Could not load loan applications: " + error.message;
  }
}


/* SMARTCHAMA LOAN REPAYMENT DEMO */

let smartChamaRepayments = [];

// Populate the approved loans dropdown

async function renderRepaymentOptions() {
  const select = document.getElementById("repaymentLoan");

  if (!select) return;

  const currentUser = window.smartChamaCurrentUser;

  select.innerHTML = '<option value="">Choose a loan</option>';

  if (!currentUser) return;

  try {
    const { data: loans, error } = await smartChamaDB
      .from("loans")
      .select("id, amount, outstanding, status")
      .eq("group_id", currentUser.group_id)
      .eq("member_id", currentUser.id)
      .eq("status", "Approved")
      .gt("outstanding", 0);

    if (error) throw error;

    loans.forEach(function(loan) {
      const option = document.createElement("option");

      option.value = loan.id;
      option.textContent =
        "KES " + Number(loan.outstanding).toLocaleString("en-KE") +
        " outstanding";

      select.appendChild(option);
    });

  } catch (error) {
    console.error("Loading approved loans error:", error);
    alert("Could not load your approved loans: " + error.message);
  }
}

/* SUBMIT LOAN REPAYMENT TO SUPABASE */

const repaymentForm = document.getElementById("repaymentForm");

if (repaymentForm) {
  repaymentForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const currentUser = window.smartChamaCurrentUser;

    if (!currentUser) {
      alert("Please log in first.");
      return;
    }

    const loanId = document.getElementById("repaymentLoan").value;

    const amount = Number(
      document.getElementById("repaymentAmount").value
    );

    if (!loanId) {
      alert("Please select an approved loan.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid repayment amount.");
      return;
    }

    try {
      // Confirm the selected loan belongs to this member
      const { data: loan, error: loanError } = await smartChamaDB
        .from("loans")
        .select("id, outstanding, status")
        .eq("id", loanId)
        .eq("member_id", currentUser.id)
        .eq("group_id", currentUser.group_id)
        .eq("status", "Approved")
        .gt("outstanding", 0)
        .single();

      if (loanError) throw loanError;

      if (amount > Number(loan.outstanding)) {
        alert("Repayment cannot exceed the outstanding loan balance.");
        return;
      }

      // Save repayment as Pending for Treasurer verification
      const { error: repaymentError } = await smartChamaDB
        .from("repayments")
        .insert({
          loan_id: loanId,
          amount: amount,
          status: "Pending"
        });

      if (repaymentError) throw repaymentError;

      repaymentForm.reset();

      await renderRepaymentOptions();

      alert("Your repayment has been submitted for verification.");

    } catch (error) {
      console.error("Repayment submission error:", error);
      alert("Could not submit repayment: " + error.message);
    }
  });
}


async function renderRepaymentHistory() {
  const container = document.getElementById("repaymentHistory");

  if (!container) return;

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) {
    container.textContent = "Please log in to view repayments.";
    return;
  }

  container.textContent = "Loading repayment history...";

  try {
    // Find this member's loans
    const { data: loans, error: loanError } = await smartChamaDB
      .from("loans")
      .select("id")
      .eq("group_id", currentUser.group_id)
      .eq("member_id", currentUser.id);

    if (loanError) throw loanError;

    container.innerHTML = "";

    if (!loans || loans.length === 0) {
      container.textContent = "No repayments recorded yet.";
      return;
    }

    const loanIds = loans.map(loan => loan.id);

    // Load repayments belonging to those loans
    const { data: repayments, error: repaymentError } =
      await smartChamaDB
        .from("repayments")
        .select("*")
        .in("loan_id", loanIds)
        .order("created_at", { ascending: false });

    if (repaymentError) throw repaymentError;

    if (!repayments || repayments.length === 0) {
      container.textContent = "No repayments recorded yet.";
      return;
    }

    repayments.forEach(function(item) {
      const card = document.createElement("div");
      card.className = "loan-record";

      const heading = document.createElement("h4");
      heading.textContent = "Loan Repayment";

      const amount = document.createElement("p");
      amount.textContent =
        "Amount: KES " +
        Number(item.amount).toLocaleString("en-KE");

      const date = document.createElement("p");
      date.textContent =
        "Date: " +
        new Date(item.created_at).toLocaleString("en-KE");

      const status = document.createElement("p");
      status.textContent = "Status: " + item.status;

      card.append(heading, amount, date, status);

      container.appendChild(card);
    });

  } catch (error) {
    console.error("Repayment history error:", error);
    container.textContent =
      "Could not load repayment history: " + error.message;
  }
}



/* TREASURER REPAYMENT MANAGEMENT */


async function renderTreasurerRepayments() {
  const container = document.getElementById(
    "treasurerRepaymentRecords"
  );

  const totalDisplay = document.getElementById(
    "treasurerRepaymentTotal"
  );

  if (!container || !totalDisplay) return;

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) return;

  container.textContent = "Loading repayment records...";

  try {
    const { data: loans, error: loanError } = await smartChamaDB
      .from("loans")
      .select("id, member_id, amount, outstanding, status")
      .eq("group_id", currentUser.group_id);

    if (loanError) throw loanError;

    const loanIds = loans.map(loan => loan.id);

    if (loanIds.length === 0) {
      container.textContent = "No repayment records yet.";
      totalDisplay.textContent = "KES 0";
      return;
    }

    const { data: repayments, error: repaymentError } =
      await smartChamaDB
        .from("repayments")
        .select("*")
        .in("loan_id", loanIds)
        .order("created_at", { ascending: false });

    if (repaymentError) throw repaymentError;

    const memberIds = [...new Set(loans.map(loan => loan.member_id))];

    const { data: members, error: memberError } = await smartChamaDB
      .from("group_members")
      .select("id, full_name")
      .in("id", memberIds);

    if (memberError) throw memberError;

    container.innerHTML = "";

    let verifiedTotal = 0;

    repayments.forEach(function(item) {
      const loan = loans.find(
        loan => loan.id === item.loan_id
      );

      const member = loan
        ? members.find(person => person.id === loan.member_id)
        : null;

      if (item.status === "Approved") {
        verifiedTotal += Number(item.amount);
      }

      const card = document.createElement("div");
      card.className = "loan-record";

      const heading = document.createElement("h4");
      heading.textContent =
        (member ? member.full_name : "Group Member") +
        " — Repayment";

      const amount = document.createElement("p");
      amount.textContent =
        "Amount: KES " +
        Number(item.amount).toLocaleString("en-KE");

      const date = document.createElement("p");
      date.textContent =
        "Date: " +
        new Date(item.created_at).toLocaleString("en-KE");

      const status = document.createElement("p");
      status.textContent = "Status: " + item.status;

      const loanInfo = document.createElement("p");
      loanInfo.textContent = loan
        ? "Loan amount: KES " +
          Number(loan.amount).toLocaleString("en-KE") +
          " | Outstanding: KES " +
          Number(loan.outstanding).toLocaleString("en-KE")
        : "Loan details unavailable";

      card.append(heading, amount, date, loanInfo, status);

      if (item.status === "Pending") {
        const approveButton = document.createElement("button");
        approveButton.type = "button";
        approveButton.textContent = "Verify Repayment";

        approveButton.addEventListener("click", async function() {
          approveButton.disabled = true;

          try {
            const { error } = await smartChamaDB.rpc(
              "verify_smartchama_repayment",
              { p_repayment_id: item.id }
            );

            if (error) throw error;

            alert("Repayment verified successfully!");

            await renderTreasurerRepayments();
            await renderTreasurerLoans();
            await renderMyLoans();
            await renderRepaymentOptions();
            await renderRepaymentHistory();
            renderSmartChamaReports();

          } catch (error) {
            approveButton.disabled = false;
            console.error("Repayment verification error:", error);
            alert("Could not verify repayment: " + error.message);
          }
        });

        const rejectButton = document.createElement("button");
        rejectButton.type = "button";
        rejectButton.textContent = "Reject Repayment";
        rejectButton.className = "reject-btn";

        rejectButton.addEventListener("click", async function() {
          rejectButton.disabled = true;

          try {
            const { error } = await smartChamaDB
              .from("repayments")
              .update({ status: "Rejected" })
              .eq("id", item.id)
              .eq("status", "Pending");

            if (error) throw error;

            alert("Repayment rejected.");

            await renderTreasurerRepayments();
            await renderRepaymentHistory();

          } catch (error) {
            rejectButton.disabled = false;
            console.error("Repayment rejection error:", error);
            alert("Could not reject repayment: " + error.message);
          }
        });

        card.append(approveButton, rejectButton);
      }

      container.appendChild(card);
    });

    if (repayments.length === 0) {
      container.textContent = "No repayment records yet.";
    }

    totalDisplay.textContent =
      "KES " + verifiedTotal.toLocaleString("en-KE");

  } catch (error) {
    console.error("Treasurer repayment loading error:", error);
    container.textContent =
      "Could not load repayments: " + error.message;
  }
}

  
function renderHomeSummary() {

  const records = window.smartChamaRecords || [];
  const loans = window.smartChamaLoans || [];
  const members = smartChamaMembers || [];

  // Approved group savings
  const savings = records
    .filter(item => item.status === "Approved")
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  // Outstanding loan balances
  const outstanding = loans
    .filter(loan =>
      loan.status === "Approved" || loan.status === "Paid"
    )
    .reduce(
      (total, loan) => total + Number(loan.outstanding || 0),
      0
    );

  // Pending contributions and loan applications
  const pendingContributions = records.filter(item =>
    item.status === "Pending" || item.status === "Unverified"
  ).length;

  const pendingLoans = loans.filter(
    loan => loan.status === "Pending"
  ).length;

  const pendingRequests = pendingContributions + pendingLoans;

  // Display figures
  document.getElementById("homeTotalSavings").textContent =
    "KES " + savings.toLocaleString("en-KE");

  document.getElementById("homeTotalMembers").textContent =
    members.length;

  document.getElementById("homeOutstandingLoans").textContent =
    "KES " + outstanding.toLocaleString("en-KE");

  document.getElementById("homePendingRequests").textContent =
    pendingRequests;
}
// LOAD SMARTCHAMA DATA

function loadSmartChamaData() {
  try {
    const savedMembers = localStorage.getItem("smartChamaMembers");
    const savedLoans = localStorage.getItem("smartChamaLoans");
    const savedRepayments = localStorage.getItem("smartChamaRepayments");
    const savedRecords = localStorage.getItem("smartChamaRecords");

    if (savedMembers) {
      smartChamaMembers = JSON.parse(savedMembers);
    }

    if (savedLoans) {
      smartChamaLoans = JSON.parse(savedLoans);
      window.smartChamaLoans = smartChamaLoans;
    }

    if (savedRepayments) {
      smartChamaRepayments = JSON.parse(savedRepayments);
    }

    if (savedRecords) {
      window.smartChamaRecords = JSON.parse(savedRecords);
    }

  } catch (error) {
    console.error("SmartChama loading error:", error);
  }
}

// Restore saved records
loadSmartChamaData();
// Refresh screens using saved records
renderMembers();
renderSmartChamaReports();
renderHomeSummary();

// SMARTCHAMA MEETING MINUTES

let smartChamaMinutes = JSON.parse(
  localStorage.getItem("smartChamaMinutes") || "[]"
);

function saveSmartChamaMinutes() {
  localStorage.setItem(
    "smartChamaMinutes",
    JSON.stringify(smartChamaMinutes)
  );
}

function renderSavedMinutes() {
  const container = document.getElementById("savedMinutesList");

  if (!container) return;

  container.innerHTML = "<h3>Saved Meeting Minutes</h3>";

  if (smartChamaMinutes.length === 0) {
    container.innerHTML += "<p>No meeting minutes saved yet.</p>";
    return;
  }

  smartChamaMinutes.forEach(function(item) {
    const card = document.createElement("div");
    card.className = "summary-card";

    const heading = document.createElement("h4");
    heading.textContent = item.title;

    const date = document.createElement("p");
    date.textContent = "Date: " + item.date;

    const status = document.createElement("p");
    status.textContent = "Status: " + item.status;

    card.appendChild(heading);
    card.appendChild(date);
    card.appendChild(status);

    container.appendChild(card);
  });
}

function initializeMinutesForm() {
  

  const minutesForm = document.getElementById("minutesForm");

  if (!minutesForm) {
    console.log("Minutes form not found!");
    return;
  }

  minutesForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const minutes = {
      id: Date.now(),
      title: document.getElementById("minutesTitle").value.trim(),
      date: document.getElementById("minutesDate").value,
      venue: document.getElementById("minutesVenue").value.trim(),
      attendees: document.getElementById("minutesAttendees").value.trim(),
      agenda: document.getElementById("minutesAgenda").value.trim(),
      discussion: document.getElementById("minutesDiscussion").value.trim(),
      resolutions: document.getElementById("minutesResolutions").value.trim(),
      actions: document.getElementById("minutesActions").value.trim(),
      status: "Draft"
    };

    smartChamaMinutes.push(minutes);

    saveSmartChamaMinutes();
    renderSavedMinutes();

    minutesForm.reset();

    alert("Meeting minutes saved successfully!");
  });

  renderSavedMinutes();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeMinutesForm);
} else {
  initializeMinutesForm();
}


// SMARTCHAMA ANNOUNCEMENT RECIPIENTS
const announcementRecipients =
  document.getElementById("announcementRecipients");

const selectedMembersArea =
  document.getElementById("selectedMembersArea");

const announcementMemberList =
  document.getElementById("announcementMemberList");

// Load active members from Supabase
async function loadAnnouncementMembers() {

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) {
    announcementMemberList.textContent =
      "Please log in first.";
    return;
  }

  announcementMemberList.textContent =
    "Loading members...";

  try {

    const { data: members, error } =
      await smartChamaDB
        .from("group_members")
        .select("id, full_name, role")
        .eq("group_id", currentUser.group_id)
        .eq("status", "Active")
        .order("full_name");

    if (error) throw error;

    announcementMemberList.innerHTML = "";

    if (!members || members.length === 0) {
      announcementMemberList.textContent =
        "No active members found.";
      return;
    }

    members.forEach(function(member) {

      const label = document.createElement("label");

      const checkbox = document.createElement("input");

      checkbox.type = "checkbox";
      checkbox.name = "announcementMember";
      checkbox.value = member.id;

      label.style.display = "flex";
      label.style.alignItems = "center";
      label.style.gap = "10px";
      label.style.marginBottom = "10px";

      label.appendChild(checkbox);
      label.appendChild(
        document.createTextNode(
          member.full_name + " (" + member.role + ")"
        )
      );

      announcementMemberList.appendChild(label);

    });

  } catch (error) {

    announcementMemberList.textContent =
      "Could not load members: " + error.message;

  }
}

// Show member list when Selected Members is chosen
if (announcementRecipients) {

  announcementRecipients.addEventListener(
    "change",
    function() {

      if (this.value === "selected") {

        selectedMembersArea.classList.remove("hidden");

        loadAnnouncementMembers();

      } else {

        selectedMembersArea.classList.add("hidden");

      }

    }
  );

  }

/* SMARTCHAMA SEND ANNOUNCEMENT */

const smartChamaAnnouncementForm =
  document.getElementById("announcementForm");

const smartChamaAnnouncementHistory =
  document.getElementById("announcementHistory");

// Display messages without using alerts
function showAnnouncementStatus(message, color) {
  let status = document.getElementById(
    "announcementStatus"
  );

  if (!status) {
    status = document.createElement("p");
    status.id = "announcementStatus";

    smartChamaAnnouncementForm.prepend(status);
  }

  status.textContent = message;
  status.style.color = color || "green";
}

// Load communication history
async function loadAnnouncementHistory() {

  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) return;

  const { data, error } = await smartChamaDB
    .from("announcements")
    .select("id, title, message, recipient_type, channel, created_at")
    .eq("group_id", currentUser.group_id)
    .order("created_at", { ascending: false });

  if (error) {
    smartChamaAnnouncementHistory.textContent =
      "Could not load communication history.";
    return;
  }

  smartChamaAnnouncementHistory.innerHTML = "";

  if (!data || data.length === 0) {
    smartChamaAnnouncementHistory.textContent =
      "No announcements sent yet.";
    return;
  }

  data.forEach(function(item) {

    const card = document.createElement("div");

    const heading = document.createElement("h4");
    heading.textContent = item.title;

    const message = document.createElement("p");
    message.textContent = item.message;

    const details = document.createElement("small");
    details.textContent =
      (item.recipient_type === "all"
        ? "All Active Members"
        : "Selected Members") +
      " | " +
      new Date(item.created_at).toLocaleString();

    card.appendChild(heading);
    card.appendChild(message);
    card.appendChild(details);

    card.style.padding = "12px";
    card.style.marginBottom = "12px";
    card.style.border = "1px solid #ccc";
    card.style.borderRadius = "8px";

    smartChamaAnnouncementHistory.appendChild(card);
  });
}

// Send announcement
if (smartChamaAnnouncementForm) {

  smartChamaAnnouncementForm.addEventListener(
    "submit",
    async function(event) {

      event.preventDefault();

      const currentUser = window.smartChamaCurrentUser;

      if (!currentUser) {
        showAnnouncementStatus(
          "Please log in first.",
          "red"
        );
        return;
      }

      const title = document.getElementById(
        "announcementTitle"
      ).value.trim();

      const message = document.getElementById(
        "announcementMessage"
      ).value.trim();

      const recipientType = document.getElementById(
        "announcementRecipients"
      ).value;

      const channel = document.getElementById(
        "announcementChannel"
      ).value;

      // Only in-app delivery is connected so far
      if (channel !== "in_app") {
        showAnnouncementStatus(
          "Please choose In-App Announcement. Email and SMS are not connected yet.",
          "red"
        );
        return;
      }

      let selectedMemberIds = [];

      if (recipientType === "selected") {

        selectedMemberIds = Array.from(
          document.querySelectorAll(
            'input[name="announcementMember"]:checked'
          )
        ).map(function(checkbox) {
          return checkbox.value;
        });

        if (selectedMemberIds.length === 0) {
          showAnnouncementStatus(
            "Please select at least one member.",
            "red"
          );
          return;
        }
      }

      const submitButton =
        smartChamaAnnouncementForm.querySelector(
          'button[type="submit"]'
        );

      submitButton.disabled = true;
      submitButton.textContent = "Sending...";

      try {
console.log("MEETING DATA:", {
  group_id: currentUser.group_id,
  created_by_member_id: currentUser.id,
  title: title,
  meeting_date: date,
  meeting_time: time,
  venue: venue,
  agenda: agenda,
  recipient_type: recipientType
});
        // Save the announcement
        const { data: announcement, error } =
          await smartChamaDB
            .from("announcements")
            .insert({
              group_id: currentUser.group_id,
              sender_member_id: currentUser.id,
              title: title,
              message: message,
              recipient_type: recipientType,
              channel: channel
            })
            .select("id")
            .single();

        if (error) throw error;

        // Save selected recipients
        if (recipientType === "selected") {

          const recipientRows = selectedMemberIds.map(
            function(memberId) {
              return {
                announcement_id: announcement.id,
                member_id: memberId
              };
            }
          );

          const { error: recipientError } =
            await smartChamaDB
              .from("announcement_recipients")
              .insert(recipientRows);

          if (recipientError) {
            throw new Error(
              "Announcement saved, but recipient saving failed: " +
              recipientError.message
            );
          }
        }

        showAnnouncementStatus(
          "Announcement sent successfully!",
          "green"
        );

        smartChamaAnnouncementForm.reset();

        document.getElementById(
          "selectedMembersArea"
        ).classList.add("hidden");

        await loadAnnouncementHistory();

      } catch (error) {

        showAnnouncementStatus(
          "Could not send announcement: " + error.message,
          "red"
        );

      } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Send Announcement";

      }

    }
  );
}

/* SMARTCHAMA MEMBER ANNOUNCEMENT INBOX */

async function loadMemberAnnouncements() {

  const currentUser = window.smartChamaCurrentUser;

  const countBox = document.getElementById(
    "memberAnnouncementCount"
  );

  const listBox = document.getElementById(
    "memberAnnouncementList"
  );

  if (!countBox || !listBox) return;

  if (!currentUser) {
    countBox.textContent = "";
    listBox.textContent = "Please log in to view announcements.";
    return;
  }

  countBox.textContent = "Loading...";
  listBox.textContent = "Please wait...";

  try {

    // Get announcements visible to this member
    const { data, error } = await smartChamaDB
      .from("announcements")
      .select("id, title, message, sender_member_id, recipient_type, created_at")
      .eq("group_id", currentUser.group_id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    listBox.innerHTML = "";

    if (!data || data.length === 0) {
      countBox.textContent = "You have 0 announcements.";
      listBox.textContent = "No announcements yet.";
      return;
    }

    const announcementIds = data.map(
      item => item.id
    );

    // Get read records belonging to this member
    const { data: readRecords, error: readError } =
      await smartChamaDB
        .from("announcement_reads")
        .select("announcement_id")
        .eq("member_id", currentUser.id);

    if (readError) throw readError;

    const readIds = new Set(
      readRecords.map(item => item.announcement_id)
    );

    // Get selected recipients for these announcements
    const { data: recipientRecords, error: recipientError } =
      await smartChamaDB
        .from("announcement_recipients")
        .select("announcement_id, member_id")
        .in("announcement_id", announcementIds);

    if (recipientError) throw recipientError;

    const selectedIds = new Set(
      recipientRecords
        .filter(item => item.member_id === currentUser.id)
        .map(item => item.announcement_id)
    );

    let unreadCount = 0;

    data.forEach(function(item) {

      const isRecipient =
        item.recipient_type === "all" ||
        selectedIds.has(item.id);

      const isRead = readIds.has(item.id);

      if (isRecipient && !isRead) {
        unreadCount++;
      }

      const card = document.createElement("div");

      const heading = document.createElement("h4");
      heading.textContent = "📢 " + item.title;

      const message = document.createElement("p");
      message.textContent = item.message;

      const date = document.createElement("small");
      date.textContent = new Date(
        item.created_at
      ).toLocaleString();

      const status = document.createElement("p");

      if (!isRecipient) {
        status.textContent = "Sent by you";
      } else if (isRead) {
        status.textContent = "✓ READ";
        status.style.color = "green";
      } else {
        status.textContent = "● UNREAD";
        status.style.color = "red";
        status.style.fontWeight = "bold";
      }

      card.appendChild(heading);
      card.appendChild(message);
      card.appendChild(date);
      card.appendChild(status);

      // Show Mark as Read only to intended recipients
      if (isRecipient && !isRead) {

        const readButton = document.createElement("button");

        readButton.type = "button";
        readButton.textContent = "Mark as Read";

        readButton.addEventListener("click", async function() {

          readButton.disabled = true;
          readButton.textContent = "Saving...";

          const { error: saveError } = await smartChamaDB
            .from("announcement_reads")
            .insert({
              announcement_id: item.id,
              member_id: currentUser.id
            });

          if (saveError) {

            readButton.disabled = false;
            readButton.textContent = "Mark as Read";

            alert("Could not mark as read: " + saveError.message);
            return;
          }

          await loadMemberAnnouncements();

        });

        card.appendChild(readButton);
      }

      card.style.padding = "12px";
      card.style.marginBottom = "12px";
      card.style.border = "1px solid #ccc";
      card.style.borderRadius = "8px";

      listBox.appendChild(card);

    });

    countBox.textContent =
      unreadCount + " unread announcement(s).";

  } catch (error) {

    countBox.textContent = "Unable to load announcements.";
    listBox.textContent = error.message;

  }
}

/* SMARTCHAMA MEETING & EVENTS SYSTEM */

// Show meeting status without alerts
function showEventStatus(message, color) {
  const status = document.getElementById("eventStatus");

  if (status) {
    status.textContent = message;
    status.style.color = color || "green";
  }
}

// Load active members for meeting invitations
async function loadEventMembers() {

  const currentUser = window.smartChamaCurrentUser;
  const memberList = document.getElementById("eventMemberList");

  if (!currentUser || !memberList) return;

  memberList.textContent = "Loading members...";

  try {

    const { data, error } = await smartChamaDB
      .from("group_members")
      .select("id, full_name, role")
      .eq("group_id", currentUser.group_id)
      .eq("status", "Active")
      .order("full_name");

    if (error) throw error;

    memberList.innerHTML = "";

    if (!data || data.length === 0) {
      memberList.textContent = "No active members found.";
      return;
    }

    data.forEach(function(member) {

      const label = document.createElement("label");
      const checkbox = document.createElement("input");

      checkbox.type = "checkbox";
      checkbox.name = "eventMember";
      checkbox.value = member.id;

      label.appendChild(checkbox);
      label.appendChild(
        document.createTextNode(
          member.full_name + " (" + member.role + ")"
        )
      );

      memberList.appendChild(label);

    });

  } catch (error) {
    memberList.textContent =
      "Could not load members: " + error.message;
  }
}

// Show selected members area when needed
const eventRecipientSelect =
  document.getElementById("eventRecipients");

if (eventRecipientSelect) {

  eventRecipientSelect.addEventListener("change", function() {

    const area = document.getElementById(
      "eventSelectedMembers"
    );

    if (this.value === "selected") {
      area.classList.remove("hidden");
      loadEventMembers();
    } else {
      area.classList.add("hidden");
    }

  });
}

// Load published meetings
async function loadPublishedEvents() {

  const currentUser = window.smartChamaCurrentUser;
  const eventsBox = document.getElementById("publishedEvents");

  if (!currentUser || !eventsBox) return;

  eventsBox.textContent = "Loading meetings...";

  try {

    const { data, error } = await smartChamaDB
      .from("group_events")
      .select("*")
      .eq("group_id", currentUser.group_id)
      .order("meeting_date", { ascending: true });

    if (error) throw error;

    eventsBox.innerHTML = "";

    if (!data || data.length === 0) {
      eventsBox.textContent = "No meetings published yet.";
      return;
    }

    data.forEach(function(item) {

      const card = document.createElement("div");

      const title = document.createElement("h4");
      title.textContent = "📅 " + item.title;

      const date = document.createElement("p");
      date.textContent =
        "Date: " + item.meeting_date +
        " | Time: " + item.meeting_time;

      const venue = document.createElement("p");
      venue.textContent = "📍 Venue: " + item.venue;

      const agenda = document.createElement("p");
      agenda.textContent = "Agenda: " + (item.agenda || "");

      card.appendChild(title);
      card.appendChild(date);
      card.appendChild(venue);
      card.appendChild(agenda);

      card.style.padding = "15px";
      card.style.marginBottom = "12px";
      card.style.border = "1px solid #ddd";
      card.style.borderRadius = "10px";

      eventsBox.appendChild(card);

    });

  } catch (error) {

    eventsBox.textContent =
      "Could not load meetings: " + error.message;

  }
}

// Publish meeting
const groupEventForm =
  document.getElementById("groupEventForm");

if (groupEventForm) {

  groupEventForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const currentUser = window.smartChamaCurrentUser;

    if (!currentUser) {
      showEventStatus("Please log in first.", "red");
      return;
    }
    const { data: sessionData } =
  await smartChamaDB.auth.getSession();

console.log("LOGGED IN AUTH ID:",
  sessionData.session?.user?.id);

console.log("CURRENT MEMBER ID:",
  currentUser.id);

console.log("CURRENT GROUP ID:",
  currentUser.group_id);

    const title = document.getElementById("eventTitle").value.trim();
    const date = document.getElementById("eventDate").value;
    const time = document.getElementById("eventTime").value;
    const venue = document.getElementById("eventVenue").value.trim();
    const agenda = document.getElementById("eventAgenda").value.trim();
    const recipientType = document.getElementById("eventRecipients").value;

    let selectedMembers = [];

    if (recipientType === "selected") {

      selectedMembers = Array.from(
        document.querySelectorAll(
          'input[name="eventMember"]:checked'
        )
      ).map(function(box) {
        return box.value;
      });

      if (selectedMembers.length === 0) {
        showEventStatus("Please select at least one member.", "red");
        return;
      }
    }

    const submitButton = groupEventForm.querySelector(
      'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Publishing...";

    try {
const { data: permissionCheck, error: permissionError } =
  await smartChamaDB.rpc("can_create_group_event", {
    p_group_id: currentUser.group_id,
    p_creator_id: currentUser.id
  });

console.log("MEETING PERMISSION:", permissionCheck);
console.log("PERMISSION ERROR:", permissionError);
      // Save meeting details
    console.log("VALUES SENT TO DATABASE:", {
  group_id: currentUser.group_id,
  created_by_member_id: currentUser.id,
  recipient_type: recipientType,
  title: title,
  meeting_date: date,
  meeting_time: time,
  venue: venue
});
      showEventStatus(
  "Group: " + currentUser.group_id +
  " | Creator: " + currentUser.id +
  " | Permission: " + permissionCheck,
  "blue"
);
      
const { data: newEvent, error } = await smartChamaDB
  .from("group_events")
  .insert({
    group_id: currentUser.group_id,
    created_by_member_id: currentUser.id,
    title: title,
    meeting_date: date,
    meeting_time: time,
    venue: venue,
    agenda: agenda,
    recipient_type: recipientType
  })
  .select("id")
  .single();

if (error) throw error;

console.log("PERMISSION INPUT:", {
  group_id: currentUser.group_id,
  created_by_member_id: currentUser.id
});

console.log("INSERT PAYLOAD:", JSON.stringify({
  group_id: currentUser.group_id,
  created_by_member_id: currentUser.id,
  title: title,
  meeting_date: date,
  meeting_time: time,
  venue: venue,
  agenda: agenda,
  recipient_type: recipientType
}, null, 2));
      
      console.log("INSERT RESULT:", newEvent);
console.log("INSERT ERROR:", error);
      if (error) throw error;

      // Save selected meeting recipients
      if (recipientType === "selected") {

        const recipientRows = selectedMembers.map(function(memberId) {
          return {
            event_id: newEvent.id,
            member_id: memberId
          };
        });

        const { error: recipientError } = await smartChamaDB
          .from("group_event_recipients")
          .insert(recipientRows);

        if (recipientError) {
          throw new Error(
            "Meeting saved, but invitations failed: " +
            recipientError.message
          );
        }
      }

      showEventStatus("Meeting published successfully!", "green");

      groupEventForm.reset();

      document.getElementById(
        "eventSelectedMembers"
      ).classList.add("hidden");

      await loadPublishedEvents();

} catch (error) {

  console.log("EVENT ERROR DETAILS:", JSON.stringify({
  code: error.code,
  message: error.message,
  details: error.details,
  hint: error.hint
}, null, 2));

  showEventStatus(
    "Error " + (error.code || "") + ": " + error.message,
    "red"
  );
    
    } finally {

      submitButton.disabled = false;
      submitButton.textContent = "📅 Publish Meeting";

    }

  });
}


/* SMARTCHAMA MEMBER CONTRIBUTION HISTORY */

async function loadMemberContributionData() {
  const currentUser = window.smartChamaCurrentUser;

  if (!currentUser) return;

  const history = document.getElementById("contributionHistory");
  const myBalance = document.getElementById("contributionBalance");
  const groupBalance = document.getElementById("groupTotalContributions");
  const dashboardBalance = document.getElementById("mySavings");

  if (history) {
    history.textContent = "Loading your contributions...";
  }

  try {
    // LOAD THIS MEMBER'S CONTRIBUTIONS
    const { data: records, error } = await smartChamaDB
      .from("contributions")
      .select("*")
      .eq("group_id", currentUser.group_id)
      .eq("member_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    let approvedTotal = 0;

    if (history) {
      history.innerHTML = "";
    }

    (records || []).forEach(function(item) {
      if (item.status === "Approved") {
        approvedTotal += Number(item.amount);
      }

      const card = document.createElement("div");
      card.className = "contribution-record";

      const heading = document.createElement("strong");
      heading.textContent = item.contribution_type || "Contribution";

      const amount = document.createElement("p");
      amount.textContent =
        "Amount: KES " +
        Number(item.amount).toLocaleString("en-KE");

      const method = document.createElement("p");
      method.textContent =
        "Payment: " + (item.payment_method || "Not specified");

      const status = document.createElement("p");
      status.textContent = "Status: " + item.status;

      const date = document.createElement("p");
      date.textContent = item.created_at
        ? "Date: " + new Date(item.created_at).toLocaleDateString("en-KE")
        : "";

      card.append(heading, amount, method, status, date);

      if (history) {
        history.appendChild(card);
      }
    });

    if (history && (!records || records.length === 0)) {
      history.textContent = "No contributions recorded yet.";
    }

    // UPDATE MEMBER'S APPROVED SAVINGS
    const formattedSavings =
      "KES " + approvedTotal.toLocaleString("en-KE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });

    if (myBalance) {
      myBalance.textContent = formattedSavings;
    }

    if (dashboardBalance) {
      dashboardBalance.textContent = formattedSavings;
    }

    // LOAD TOTAL APPROVED CONTRIBUTIONS FOR THE GROUP
    const { data: groupTotal, error: totalError } =
      await smartChamaDB.rpc(
        "get_group_approved_contributions",
        { p_group_id: currentUser.group_id }
      );

    if (totalError) throw totalError;

    if (groupBalance) {
      groupBalance.textContent =
        "KES " + Number(groupTotal || 0).toLocaleString("en-KE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
    }

  } catch (error) {
    if (history) {
      history.textContent =
        "Could not load contribution history: " + error.message;
    }

    console.error("Member contribution loading error:", error);
  }
}
