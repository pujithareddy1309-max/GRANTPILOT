
// GrantPilot - Supabase Grant Discovery

async function loadGrantsFromSupabase() {
  try {
    const supabase = window.grantpilotSupabase;

    if (!supabase) {
      throw new Error('Supabase is not initialized. Check your script loading order.');
    }

    const { data, error } = await supabase
      .from('grants')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      appState.grants = [];
      const grid = document.getElementById('grant-discovery-grid');

      if (grid) {
        grid.innerHTML = `
          <div class="col-span-full text-center py-12">
            <p class="text-inkMuted text-sm">
              No active grants are available right now.
            </p>
          </div>
        `;
      }

      return;
    }

    // Format Indian Rupee amounts
    function formatAmount(value) {
      if (value === null || value === undefined) return null;

      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
      }).format(value);
    }

    function formatGrantAmount(min, max) {
      const low = formatAmount(min);
      const high = formatAmount(max);

      if (low && high) return `${low} – ${high}`;
      if (low) return `From ${low}`;
      if (high) return `Up to ${high}`;

      return 'Amount not specified';
    }

    // Convert database records into the format used by GrantPilot
    appState.grants = data.map(grant => {
      const focusAreas = Array.isArray(grant.focus_areas)
        ? grant.focus_areas
        : [];

      const description = grant.description || 'No description provided.';
      const category = grant.category || 'Other';

      let deadline = 'Not specified';

      if (grant.deadline) {
        const date = new Date(`${grant.deadline}T00:00:00`);
        deadline = date.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });
      }

      return {
        id: grant.id,
        title: grant.title || 'Untitled Grant',
        funder: grant.funder || 'Funder not specified',
        category: category,
        focus_areas: focusAreas,
        amount: formatGrantAmount(grant.amount_min, grant.amount_max),
        deadline: deadline,
        description: description,
        eligibility: grant.eligibility || {},
        source_url: grant.source_url || '',

        // No match score is stored in the database yet.
        match: null,

        // Fields used by the existing Proposal Generator.
        whyMatch: description,
        exec: ` proposes an initiative aligned with the ${category} funding focus. `,
        problem: description,
        activities:
          `Proposed activities should address the following focus areas: ${
            focusAreas.length ? focusAreas.join(', ') : category
          }. These activities must be finalized according to the organization's needs and the funder's guidelines.`,
        budget:
          `Indicative funding range: ${formatGrantAmount(grant.amount_min, grant.amount_max)}. Prepare a detailed, itemized budget after confirming project activities and funder requirements.`
      };
    });

    // Select a valid grant for the Proposal Generator
    const selectedGrantExists = appState.grants.some(
      grant => grant.id === appState.selectedGrantId
    );

    if (!selectedGrantExists) {
      appState.selectedGrantId = appState.grants[0].id;
    }

    // Refresh the Grant Discovery page
    if (typeof renderGrantDiscovery === 'function') {
      renderGrantDiscovery();
    }

    // Refresh the Proposal Generator
    if (typeof renderProposalStudio === 'function') {
      renderProposalStudio();
    }

    console.log('GrantPilot: Loaded grants from Supabase:', data.length);

    if (typeof showToast === 'function') {
      showToast(`${data.length} grants loaded from Supabase.`);
    }

  } catch (error) {
    console.error('GrantPilot grant loading error:', error);

    if (typeof showToast === 'function') {
      showToast('Could not load grants. Check the browser console.');
    }
  }
}

// Load grants after the page scripts have been initialized.
window.addEventListener('DOMContentLoaded', () => {
  loadGrantsFromSupabase();
});
