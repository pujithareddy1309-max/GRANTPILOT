
(() => {
  let currentUser = null;
  let organizationId = null;

  const fieldMap = {
    "f-org-name": "org_name",
    "f-reg-number": "registration_number",
    "f-year-est": "year_established",
    "f-org-type": "org_type",
    "f-email": "email",
    "f-phone": "phone",
    "f-website": "website",
    "f-state": "state",
    "f-address": "address",
    "f-proj-title": "project_title",
    "f-proj-focus": "project_focus",
    "f-proj-beneficiaries": "beneficiaries",
    "f-proj-outcomes": "project_outcomes"
  };

  function getClient() {
    return window.grantpilotSupabase;
  }

  function showStatus(message, isError = false) {
    const status = document.getElementById("autosave-status-text");

    if (status) {
      status.textContent = message;
      status.style.color = isError ? "#b42318" : "";
    }

    if (typeof window.showToast === "function") {
      window.showToast(message);
    } else {
      console.log(message);
    }
  }

  function readForm() {
    const data = {};

    Object.entries(fieldMap).forEach(([elementId, column]) => {
      const element = document.getElementById(elementId);
      if (element) data[column] = element.value.trim() || null;
    });

    const year = document.getElementById("f-year-est").value;
    data.year_established = year ? Number(year) : null;

    const fundingText =
      document.getElementById("f-proj-funding").value.trim();

    if (fundingText) {
      const cleaned = fundingText.replace(/[^\d.-]/g, "");
      data.funding_required = cleaned ? Number(cleaned) : null;
    } else {
      data.funding_required = null;
    }

    return data;
  }

  function fillForm(data) {
    Object.entries(fieldMap).forEach(([elementId, column]) => {
      const element = document.getElementById(elementId);
      if (element) element.value = data[column] ?? "";
    });

    const funding = document.getElementById("f-proj-funding");
    if (funding) {
      funding.value = data.funding_required == null
        ? ""
        : "₹" + Number(data.funding_required).toLocaleString("en-IN");
    }

    if (typeof window.onProfileFieldChange === "function") {
      window.onProfileFieldChange();
    }
  }

  async function loadOrganization(user) {
    const client = getClient();
    if (!client || !user) return;

    currentUser = user;

    const { data, error } = await client
      .from("organizations")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Organization load error:", error);
      showStatus("Could not load organization profile.", true);
      return;
    }

    if (!data) {
      organizationId = null;
      showStatus("No saved organization profile yet.");
      return;
    }

    organizationId = data.id;
    fillForm(data);
    showStatus("Organization profile loaded.");
  }

  async function saveOrganization(event) {
    if (event) event.preventDefault();

    const client = getClient();

    if (!client || !currentUser) {
      showStatus("Please log in before saving.", true);
      return;
    }

    const data = readForm();

    if (!data.org_name || !data.registration_number) {
      showStatus("Please enter the organization name and registration number.", true);
      return;
    }

    data.owner_id = currentUser.id;

    const saveButton = document.querySelector(
      '#page-organization-profile form button[type="submit"]'
    );

    if (saveButton) {
      saveButton.disabled = true;
      saveButton.textContent = "Saving...";
    }

    try {
      const { data: saved, error } = await client
        .from("organizations")
        .upsert(data, { onConflict: "owner_id" })
        .select()
        .single();

      if (error) throw error;

      organizationId = saved.id;

      if (typeof window.onProfileFieldChange === "function") {
        window.onProfileFieldChange();
      }

      showStatus("Organization profile saved successfully!");
    } catch (error) {
      console.error("Organization save error:", error);
      showStatus(error.message || "Could not save organization profile.", true);
    } finally {
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.textContent = "Save Organization Profile";
      }
    }
  }

  // Replace the original demo-only save handler.
  window.handleSaveOrgProfile = saveOrganization;

  // Receive the authenticated user from grantpilot-auth.js.
  window.addEventListener("grantpilot-auth-ready", (event) => {
    const user = event.detail?.user;

    if (user) loadOrganization(user);
    else currentUser = null;
  });

  // Expose functions for testing.
  window.loadGrantPilotOrganization = loadOrganization;
  window.saveGrantPilotOrganization = saveOrganization;

})();
