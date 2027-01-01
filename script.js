
// SMARTCHAMA SUPABASE CONNECTION

const SUPABASE_URL = "https://wuzhoxyixbualkadolza.supabase.co";

const SUPABASE_KEY = "sb_publishable_bIRH-ccOkhdgxq1K9V9eA_9N2y1hpi";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

console.log("SmartChama Supabase connected successfully!");
// ADMINISTRATOR ACCOUNT REGISTRATION

async function registerAdministrator(name, email, password) {
  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: name
        },
        emailRedirectTo: "https://asakania-254.github.io/SmartChama/"
      }
    });

    if (error) throw error;

    alert(
      "Registration received! Please check your email " +
      "and confirm your account before signing in."
    );

    return data;

  } catch (error) {
    alert("Registration failed: " + error.message);
    return null;
  }
}


// CONNECT GROUP REGISTRATION FORM

const registrationForm = document.getElementById(
  "groupRegistrationForm"
);

if (registrationForm) {
  registrationForm.addEventListener("submit", async function(event) {
    event.preventDefault();

  const groupDetails = {
  group_name: document.getElementById("groupName").value.trim(),
  group_type: document.getElementById("groupType").value,
  county: document.getElementById("county").value.trim(),
  town: document.getElementById("town").value.trim(),
  phone: document.getElementById("groupPhone").value.trim(),
  admin_name: document.getElementById("adminName").value.trim(),
  admin_email: document.getElementById("adminEmail").value.trim().toLowerCase()
};

    const adminEmail = document.getElementById("adminEmail").value.trim();
    const adminPassword = document.getElementById("adminPassword").value;

    if (adminPassword.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    localStorage.setItem(
      "smartchama_pending_group",
      JSON.stringify(groupDetails)
    );

    const button = registrationForm.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Creating Account...";

    const result = await registerAdministrator(
      groupDetails.admin_name,
      adminEmail,
      adminPassword
    );

    button.disabled = false;
    button.textContent = "Register My Group";

    if (result && result.user) {
      alert("Please confirm your email. Your group details have been saved for the next step.");
      registrationForm.reset();
    }
  });
}


// SMARTCHAMA GROUP LOGIN

const loginForm = document.getElementById("groupLoginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    const button = loginForm.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Signing In...";

    try {
      const { data, error } =
        await supabaseClient.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) throw error;

      // Check whether this administrator has a group to create
      const savedGroup = localStorage.getItem(
        "smartchama_pending_group"
      );

      if (savedGroup) {
        const group = JSON.parse(savedGroup);

        const { data: groupId, error: groupError } =
          await supabaseClient.rpc("register_new_group", {
            p_group_name: group.group_name,
            p_group_type: group.group_type,
            p_county: group.county,
            p_town: group.town,
            p_phone: group.phone,
            p_admin_name: group.admin_name,
p_admin_email: group.admin_email
          });

        if (groupError) throw groupError;

        localStorage.removeItem("smartchama_pending_group");

        alert("Success! Your group has been created. Group ID: " + groupId);
      } else {
        alert("Login successful! Your account is authenticated.");
      }

    } catch (error) {
      alert("Login failed: " + error.message);
    }

    button.disabled = false;
    button.textContent = "Sign In";
  });
}
