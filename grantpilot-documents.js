
(() => {
  let currentUser = null;
  let organizationId = null;
  let documents = [];
  let isUploading = false;

  const BUCKET = "org-documents";
  const MAX_FILE_SIZE = 10 * 1024 * 1024;

  const allowedExtensions = [
  "pdf",
  "docx",
  "doc",
  "csv",
  "xlsx"
];

  const originalRender = window.renderProfileDocumentsTab;

  function client() {
    return window.grantpilotSupabase;
  }

  function notify(message, isError = false) {
    const toast = document.getElementById("toast-box");
    const text = document.getElementById("toast-message");

    if (text) {
      text.textContent = message;
      if (typeof window.showToast === "function") {
        window.showToast(message);
      } else if (toast) {
        toast.classList.remove("hidden");
      }
    }

    if (isError) console.error(message);
  }

  function safeText(value) {
    return String(value ?? "");
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) {
      return (bytes / 1024).toFixed(1) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function getExtension(filename) {
    return filename.split(".").pop().toLowerCase();
  }

  async function getOrganization() {
    const { data, error } = await client()
      .from("organizations")
      .select("id")
      .eq("owner_id", currentUser.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error(
        "Please save your Organization Profile before uploading documents."
      );
    }

    organizationId = data.id;
    return data.id;
  }

  async function loadDocuments() {
    if (!currentUser) return;

    try {
      await getOrganization();

      const { data, error } = await client()
        .from("documents")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      documents = data || [];
      renderDocuments();
    } catch (error) {
      console.error("Document loading error:", error);
      notify(error.message || "Could not load documents.", true);
    }
  }

  async function uploadFiles(fileList) {
    if (!currentUser || !client()) {
      notify("Please log in before uploading documents.", true);
      return;
    }

    if (isUploading) {
      notify("Please wait for the current upload to finish.");
      return;
    }

    const files = Array.from(fileList || []);
    if (!files.length) return;

    isUploading = true;

    try {
      await getOrganization();

      for (const file of files) {
        const extension = getExtension(file.name);

        if (!allowedExtensions.includes(extension)) {
          notify("Unsupported file type: " + file.name, true);
          continue;
        }

        if (file.size > MAX_FILE_SIZE) {
          notify(file.name + " exceeds the 10 MB limit.", true);
          continue;
        }

        if (file.size === 0) {
          notify(file.name + " is empty.", true);
          continue;
        }

        const safeName = file.name
          .replace(/[^a-zA-Z0-9._-]/g, "_")
          .slice(-120);

        // First folder is the authenticated user's ID,
        // as required by the Storage policies.
        const storagePath =
          currentUser.id + "/" +
          organizationId + "/" +
          crypto.randomUUID() + "-" + safeName;

        const { error: uploadError } = await client()
          .storage
          .from(BUCKET)
          .upload(storagePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type || "application/octet-stream"
          });

        if (uploadError) throw uploadError;

        const { error: insertError } = await client()
          .from("documents")
          .insert({
            organization_id: organizationId,
            file_name: file.name,
            storage_path: storagePath,
            mime_type: file.type || null,
            size_bytes: file.size,
            document_type: extension,
            uploaded_by: currentUser.id
          });

        if (insertError) {
          // Roll back the uploaded file if metadata saving fails.
          await client().storage.from(BUCKET).remove([storagePath]);
          throw insertError;
        }
      }

      await loadDocuments();
      notify("Document upload completed successfully!");

    } catch (error) {
      console.error("Upload error:", error);
      notify(error.message || "Document upload failed.", true);
    } finally {
      isUploading = false;
    }
  }

  async function downloadDocument(id) {
    const doc = documents.find(item => item.id === id);
    if (!doc) return;

    const { data, error } = await client()
      .storage
      .from(BUCKET)
      .createSignedUrl(doc.storage_path, 60);

    if (error) {
      notify(error.message, true);
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function deleteDocument(id) {
    const doc = documents.find(item => item.id === id);
    if (!doc) return;

    if (!confirm("Permanently delete " + doc.file_name + "?")) return;

    try {
      const { error: storageError } = await client()
        .storage
        .from(BUCKET)
        .remove([doc.storage_path]);

      if (storageError) throw storageError;

      const { error: dbError } = await client()
        .from("documents")
        .delete()
        .eq("id", id)
        .eq("organization_id", organizationId);

      if (dbError) throw dbError;

      await loadDocuments();
      notify("Document deleted successfully.");

    } catch (error) {
      console.error("Delete error:", error);
      notify(error.message || "Could not delete document.", true);
    }
  }

  function renderDocuments() {
    // Keep the original compliance checklist rendering.
    if (typeof originalRender === "function") {
      originalRender();
    }

    const list = document.getElementById(
      "profile-uploaded-files-list"
    );

    const count = document.getElementById(
      "profile-files-count-badge"
    );

    if (!list) return;

    if (count) count.textContent = String(documents.length);

    list.replaceChildren();

    if (!documents.length) {
      const empty = document.createElement("div");
      empty.className = "p-4 text-xs text-inkMuted text-center";
      empty.textContent = "No real documents uploaded yet.";
      list.appendChild(empty);
      return;
    }

    documents.forEach(doc => {
      const row = document.createElement("div");
      row.className =
        "p-3.5 bg-cream flex items-center justify-between gap-3";

      const details = document.createElement("div");
      details.className = "min-w-0";

      const name = document.createElement("p");
      name.className =
        "text-xs font-mono font-semibold text-ink truncate";
      name.textContent = doc.file_name;

      const size = document.createElement("p");
      size.className = "text-[11px] text-inkMuted";
      size.textContent =
        formatSize(Number(doc.size_bytes || 0)) +
        " · Stored securely";

      details.append(name, size);

      const actions = document.createElement("div");
      actions.className = "flex gap-2 shrink-0";

      const download = document.createElement("button");
      download.type = "button";
      download.textContent = "Download";
      download.className =
        "px-2.5 py-1 rounded-md text-[11px] font-semibold " +
        "bg-forestTint text-forestDark border border-forest/30";
      download.addEventListener("click", () => downloadDocument(doc.id));

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Delete";
      remove.className =
        "px-2.5 py-1 rounded-md text-[11px] font-semibold " +
        "bg-terracottaTint text-terracotta border border-terracotta/30";
      remove.addEventListener("click", () => deleteDocument(doc.id));

      actions.append(download, remove);
      row.append(details, actions);
      list.appendChild(row);
    });
  }

  // Replace the original demo-only upload handlers.
  window.handleDocInputChange = function(event) {
    uploadFiles(event.target.files);
    event.target.value = "";
  };

  window.handleDocDrop = function(event) {
    event.preventDefault();

    event.currentTarget.classList.remove(
      "border-forest",
      "bg-forestTint/40"
    );

    uploadFiles(event.dataTransfer.files);
  };

  // Replace the old renderer with the database-backed renderer.
  window.renderProfileDocumentsTab = renderDocuments;

  // Do not remove real files by their visual list index.
  // The new renderer uses database IDs for deletion.

  window.addEventListener("grantpilot-auth-ready", event => {
    currentUser = event.detail?.user || null;

    if (currentUser) {
      loadDocuments();
    } else {
      currentUser = null;
      organizationId = null;
      documents = [];
    }
  });

  // Refresh the document list when opening the Documents tab.
  window.loadGrantPilotDocuments = loadDocuments;

})();
