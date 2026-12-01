(() => {
  const TABLE = "compliance_checks";

  let client = null;
  let organizationId = null;
  let initializationPromise = null;

  async function initialize() {
    if (organizationId) return true;
    if (initializationPromise) return initializationPromise;

    initializationPromise = (async () => {
      client = window.grantpilotSupabase;
      if (!client) {
        console.error("GrantPilot: Supabase client unavailable.");
        return false;
      }

      const { data: authData, error: authError } = await client.auth.getUser();
      if (authError) throw authError;
      const user = authData?.user;
      if (!user) return false;

      const { data: organization, error } = await client
        .from("organizations")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (error) throw error;
      if (!organization) {
        console.warn("GrantPilot: Organization profile not found.");
        return false;
      }

      organizationId = organization.id;
      await loadChecks();
      return true;
    })();

    try {
      return await initializationPromise;
    } catch (error) {
      console.error("GrantPilot compliance initialization:", error);
      organizationId = null;
      return false;
    } finally {
      initializationPromise = null;
    }
  }

  async function loadChecks() {
    if (!client || !organizationId) return false;

    const { data, error } = await client
      .from(TABLE)
      .select("*")
      .eq("organization_id", organizationId);

    if (error) throw error;
    const records = data || [];

    appState.complianceAudit.forEach(item => {
      const saved = records.find(record => record.check_key === item.id);
      if (saved) item.passed = saved.status === "verified";
    });

    renderComplianceAudit();
    return true;
  }

  async function saveChecks(items) {
    if (!Array.isArray(items) || items.length === 0) return true;

    if (!organizationId) {
      const ready = await initialize();
      if (!ready || !organizationId) {
        alert("Your organisation could not be loaded. Please sign in again and retry.");
        return false;
      }
    }

    const rows = items.map(item => ({
      organization_id: organizationId,
      check_key: item.id,
      label: item.title,
      status: item.passed ? "verified" : "pending",
      verified_at: item.passed ? new Date().toISOString() : null
    }));

    const { error } = await client
      .from(TABLE)
      .upsert(rows, { onConflict: "organization_id,check_key" });

    if (error) {
      console.error("GrantPilot: Could not save compliance checks:", error);
      alert(`Could not save compliance status: ${error.message || "Please try again."}`);
      return false;
    }

    return true;
  }

  async function saveCheck(item) {
    return saveChecks([item]);
  }

  window.grantpilotCompliance = {
    initialize,
    saveCheck,
    saveChecks,
    loadChecks
  };
})();
