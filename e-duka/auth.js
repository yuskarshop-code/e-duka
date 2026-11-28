import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { EDUKA_CONFIG } from "./config.js";

const edukaConfig = EDUKA_CONFIG || {};
const supabase = createClient(edukaConfig.supabaseUrl, edukaConfig.supabaseAnonKey);

const tabLogin = document.getElementById("tab-login");
const tabSignup = document.getElementById("tab-signup");
const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const authMessage = document.getElementById("auth-message");

function showMessage(text, type = "info") {
  if (!authMessage) return;
  authMessage.textContent = text;
  authMessage.classList.remove("hidden", "error", "success", "info");
  authMessage.classList.add(type);
}

function hideMessage() {
  if (!authMessage) return;
  authMessage.textContent = "";
  authMessage.classList.add("hidden");
  authMessage.classList.remove("error", "success", "info");
}

function setActiveTab(mode) {
  hideMessage();
  const isLogin = mode === "login";

  if (tabLogin) {
    tabLogin.classList.toggle("active", isLogin);
    tabLogin.setAttribute("aria-selected", String(isLogin));
  }
  if (tabSignup) {
    tabSignup.classList.toggle("active", !isLogin);
    tabSignup.setAttribute("aria-selected", String(!isLogin));
  }
  if (loginForm) {
    loginForm.classList.toggle("hidden", !isLogin);
  }
  if (signupForm) {
    signupForm.classList.toggle("hidden", isLogin);
  }
}

async function ensureShopRecord(user, fallbackShopName = "", fallbackOwnerName = "", fallbackPhone = "") {
  if (!user || !supabase?.from) return;

  const meta = user.user_metadata || {};
  const shopName = String(fallbackShopName || meta.shop_name || "").trim();
  const ownerName = String(fallbackOwnerName || meta.owner_name || user.email || "Umucuruzi").trim();
  const phone = String(fallbackPhone || meta.phone || "").trim();

  if (!shopName) return;

  const { data: existingShop, error: selectErr } = await supabase
    .from("shops")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (selectErr || existingShop) return;

  await supabase.from("shops").insert([
    {
      owner_id: user.id,
      shop_name: shopName,
      owner_name: ownerName,
      ...(phone ? { phone } : {})
    }
  ]);
}

if (tabLogin) {
  tabLogin.addEventListener("click", () => setActiveTab("login"));
}
if (tabSignup) {
  tabSignup.addEventListener("click", () => setActiveTab("signup"));
}

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideMessage();

    const email = document.getElementById("login-email")?.value.trim() || "";
    const password = document.getElementById("login-password")?.value || "";
    const submitBtn = document.getElementById("login-submit-btn");

    if (!email || !password) {
      showMessage("Andika email na password byawe.", "error");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Birimo kwinjira...";
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Injira";
    }

    if (error) {
      showMessage(`Ntibyakunze kwinjira: ${error.message}`, "error");
      return;
    }

    if (data?.user) {
      await ensureShopRecord(data.user);
    }

    showMessage("Byakunze! Urerekezwa kuri dashboard...", "success");
    window.location.replace("dashboard.html");
  });
}

if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideMessage();

    const shopName = document.getElementById("shop-name")?.value.trim() || "";
    const ownerName = document.getElementById("owner-name")?.value.trim() || "";
    const phone = document.getElementById("signup-phone")?.value.trim() || "";
    const email = document.getElementById("signup-email")?.value.trim() || "";
    const password = document.getElementById("signup-password")?.value || "";
    const submitBtn = document.getElementById("signup-submit-btn");

    if (!shopName || !ownerName || !phone || !email || password.length < 6) {
      showMessage("Uzuza neza amakuru yose kandi password igire nibura inyuguti 6.", "error");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Birimo kohereza...";
    }

    const redirectUrl = `${window.location.origin}/index.html`;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          shop_name: shopName,
          owner_name: ownerName,
          phone
        }
      }
    });

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Iyandikishe & Wohereze Link";
    }

    if (error) {
      showMessage(`Ntibyakunze kwiyandikisha: ${error.message}`, "error");
      return;
    }

    if (data?.user && data?.session) {
      await ensureShopRecord(data.user, shopName, ownerName, phone);
      window.location.replace("dashboard.html");
      return;
    }

    showMessage(
      "Konti yafunguwe! Reba muri email yawe (cyangwa Spam) ukande kuri link yo kwemeza email, hanyuma ugaruke kuri Login winjire ukoresheje email na password yawe.",
      "success"
    );
  });
}

(async () => {
  const { data } = await supabase.auth.getSession();
  if (data?.session) {
    if (data.session.user) {
      await ensureShopRecord(data.session.user);
    }
    window.location.replace("dashboard.html");
  }
})();