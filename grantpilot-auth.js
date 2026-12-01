
(() => {
  let supabaseClient;
  let currentUser = null;

  function showMessage(message, isError = false) {
    const el = document.getElementById("auth-message");
    if (!el) return;

    el.textContent = message;
    el.style.color = isError ? "#b42318" : "#3E5E3E";
  }

  function createAuthScreen() {
    if (document.getElementById("grantpilot-auth-screen")) return;

    const screen = document.createElement("div");
    screen.id = "grantpilot-auth-screen";

    screen.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #F3EFE6;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: system-ui, sans-serif;
    `;

    screen.innerHTML = `
      <div style="
        width: 100%;
        max-width: 420px;
        background: #FAF8F3;
        border: 1px solid #DED8C8;
        border-radius: 18px;
        padding: 32px;
        box-shadow: 0 12px 40px rgba(20,20,19,.08);
      ">
        <div style="text-align:center;margin-bottom:25px">
          <div style="
            width:48px;height:48px;margin:auto;
            display:grid;place-items:center;
            background:#3E5E3E;color:white;
            border-radius:12px;font-size:23px;
          ">✦</div>
          <h1 style="font-size:27px;margin:14px 0 4px;color:#141413">
            GrantPilot
          </h1>
          <p style="font-size:13px;color:#78766F;margin:0">
            Your grant and CSR workspace
          </p>
        </div>

        <div style="display:flex;gap:8px;margin-bottom:20px">
          <button id="auth-login-tab" type="button"
            style="${tabStyle(true)}">Login</button>
          <button id="auth-signup-tab" type="button"
            style="${tabStyle(false)}">Create Account</button>
        </div>

        <form id="grantpilot-auth-form">
          <label style="${labelStyle()}">Email address</label>
          <input id="auth-email" type="email" required
            autocomplete="email" placeholder="you@example.com"
            style="${inputStyle()}">

          <label style="${labelStyle()}">Password</label>
          <input id="auth-password" type="password" required
            minlength="6" autocomplete="current-password"
            placeholder="At least 6 characters"
            style="${inputStyle()}">

          <button id="auth-submit" type="submit"
            style="
              width:100%;padding:13px;margin-top:12px;
              background:#3E5E3E;color:white;border:0;
              border-radius:9px;font-weight:700;
              cursor:pointer;font-size:14px;
            ">Login</button>

          <p id="auth-message"
            style="font-size:12px;line-height:1.5;margin-top:15px;text-align:center">
          </p>
        </form>

        <p style="
          text-align:center;font-size:11px;
          color:#78766F;margin-top:18px
        ">
          Secure authentication powered by Supabase
        </p>
      </div>
    `;

    document.body.appendChild(screen);

    document.getElementById("auth-login-tab").onclick =
      () => setMode("login");

    document.getElementById("auth-signup-tab").onclick =
      () => setMode("signup");

    document.getElementById("grantpilot-auth-form").onsubmit =
      handleAuth;
  }

  function tabStyle(active) {
    return `
      flex:1;padding:10px;border-radius:8px;
      border:1px solid ${active ? "#3E5E3E" : "#DED8C8"};
      background:${active ? "#E6EFE5" : "#EFECE3"};
      color:${active ? "#2C442C" : "#78766F"};
      font-weight:700;cursor:pointer;
    `;
  }

  function labelStyle() {
    return `
      display:block;font-size:12px;font-weight:700;
      color:#141413;margin:15px 0 7px;
    `;
  }

  function inputStyle() {
    return `
      width:100%;padding:12px;
      background:#EFECE3;border:1px solid #DED8C8;
      border-radius:8px;box-sizing:border-box;
      font-size:14px;outline:none;
    `;
  }

  let authMode = "login";

  function setMode(mode) {
    authMode = mode;

    document.getElementById("auth-login-tab").style.cssText =
      tabStyle(mode === "login");

    document.getElementById("auth-signup-tab").style.cssText =
      tabStyle(mode === "signup");

    document.getElementById("auth-submit").textContent =
      mode === "login" ? "Login" : "Create Account";

    document.getElementById("auth-password").autocomplete =
      mode === "login" ? "current-password" : "new-password";

    showMessage("");
  }

  async function handleAuth(event) {
    event.preventDefault();

    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const submit = document.getElementById("auth-submit");

    submit.disabled = true;
    submit.textContent = "Please wait...";
    showMessage("");

    try {
      if (authMode === "signup") {
        const { data, error } = await supabaseClient.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin +
              window.location.pathname
          }
        });

        if (error) throw error;

        if (data.session) {
          showMessage("Account created successfully.");
        } else {
          showMessage(
            "Account created. Check your email for the confirmation link."
          );
        }
      } else {
        const { error } =
          await supabaseClient.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;
      }
    } catch (error) {
      showMessage(error.message || "Authentication failed.", true);
    } finally {
      submit.disabled = false;
      submit.textContent =
        authMode === "login" ? "Login" : "Create Account";
    }
  }

  function updateAccountUI(user) {
    currentUser = user;

    const name = user?.email || "NGO Admin";
    const initials = name.substring(0, 2).toUpperCase();

    const adminName = document.getElementById("sidebar-admin-name");
    const avatar = document.getElementById("sidebar-avatar");
    const topAvatar = document.getElementById("top-avatar-initials");
    const accountName = document.getElementById("account-menu-name");

    if (adminName) adminName.textContent = name;
    if (avatar) avatar.textContent = initials;
    if (topAvatar) topAvatar.textContent = initials;
    if (accountName) accountName.textContent = name;

    const accountMenu = document.getElementById("account-menu");

    if (accountMenu) {
      const subtitle = accountMenu.querySelector(".text-xs.text-inkMuted");
      if (subtitle) subtitle.textContent = "Signed in";

      let logoutButton = document.getElementById("grantpilot-logout");

      if (!logoutButton) {
        logoutButton = document.createElement("button");
        logoutButton.id = "grantpilot-logout";
        logoutButton.type = "button";
        logoutButton.textContent = "Log out";
        logoutButton.className =
          "w-full rounded-lg px-2 py-2 text-left text-xs font-semibold text-terracotta hover:bg-vellum";

        logoutButton.onclick = async () => {
          const { error } = await supabaseClient.auth.signOut();
          if (error) showMessage(error.message, true);
        };

        const menuItems = accountMenu.querySelector(".space-y-1");
        if (menuItems) menuItems.appendChild(logoutButton);
      }
    }
  }

  function showWorkspace() {
    const screen = document.getElementById("grantpilot-auth-screen");
    if (screen) screen.remove();
  }

  async function startAuth() {
    createAuthScreen();

    try {
      if (!window.supabase || !window.GRANTPILOT_SUPABASE_CONFIG) {
        throw new Error(
          "Supabase library or configuration could not be loaded."
        );
      }

      const config = window.GRANTPILOT_SUPABASE_CONFIG;

      if (!config.url || !config.anonKey) {
        throw new Error("Supabase URL or publishable key is missing.");
      }

      supabaseClient = window.supabase.createClient(
        config.url,
        config.anonKey
      );

      window.grantpilotSupabase = supabaseClient;

      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;

    if (data.session?.user) {
  updateAccountUI(data.session.user);
  showWorkspace();

  if (window.grantpilotCompliance) {
    await window.grantpilotCompliance.initialize();
  }
}
      supabaseClient.auth.onAuthStateChange((event, session) => {
        if (session?.user) {
  updateAccountUI(session.user);

  window.dispatchEvent(new CustomEvent("grantpilot-auth-ready", {
    detail: { user: session.user }
  }));

  showWorkspace();

  if (window.grantpilotCompliance) {
    window.grantpilotCompliance.initialize();
  }
} else {
          updateAccountUI(null);
          createAuthScreen();
        }
      });

    } catch (error) {
      showMessage(error.message || "Could not connect to Supabase.", true);
    }
  }

  window.addEventListener("DOMContentLoaded", startAuth);
})();
