import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const config = window.MOTORIQ_SUPABASE;
const supabase = createClient(config.url, config.publishableKey);
const $ = (selector) => document.querySelector(selector);
const authPanel = $("#owner-auth");
const dashboard = $("#owner-dashboard");
const status = $("#owner-status");
const authForm = $("#owner-auth-form");
const profileForm = $("#owner-profile-form");
let authMode = "signup";

function message(text, kind = "") {
  status.textContent = text;
  status.className = "owner-status" + (kind ? " " + kind : "");
}
function showSignedOut() {
  authPanel.hidden = false;
  dashboard.hidden = true;
}
function showSignedIn(user) {
  authPanel.hidden = true;
  dashboard.hidden = false;
  $("#owner-email").textContent = user.email || "Signed in";
}
async function loadProfile(user) {
  const { data, error } = await supabase.from("business_profiles")
    .select("business_name,category,city,state,email,website,phone,description,approval_status,featured_tier")
    .eq("owner_id", user.id).maybeSingle();
  if (error) {
    message("Could not load your profile. Make sure the MOTORIQ database setup has been run.", "error");
    return;
  }
  if (!data) {
    profileForm.reset();
    $("#owner-approval").textContent = "No profile submitted yet";
    $("#owner-tier").textContent = "Basic listing";
    return;
  }
  for (const field of ["business_name","category","city","state","email","website","phone","description"]) {
    const input = profileForm.elements.namedItem(field);
    if (input) input.value = data[field] || "";
  }
  $("#owner-approval").textContent = data.approval_status === "approved" ? "Approved" : data.approval_status === "rejected" ? "Needs changes" : "Pending manual review";
  $("#owner-tier").textContent = data.featured_tier === "spotlight" ? "Business spotlight" : data.featured_tier === "featured" ? "Featured listing" : "Basic listing";
}
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("#owner-auth-email").value.trim();
  const password = $("#owner-auth-password").value;
  const button = authForm.querySelector("button[type=submit]");
  button.disabled = true;
  message(authMode === "signup" ? "Creating your account…" : "Signing in…");
  const result = authMode === "signup"
    ? await supabase.auth.signUp({ email, password })
    : await supabase.auth.signInWithPassword({ email, password });
  button.disabled = false;
  if (result.error) return message(result.error.message, "error");
  if (authMode === "signup" && !result.data.session) {
    return message("Account created. Check your email to confirm it, then return here to sign in.", "success");
  }
  if (result.data.user) {
    showSignedIn(result.data.user);
    await loadProfile(result.data.user);
    message("You're signed in. Your listing stays pending until MOTORIQ reviews it.", "success");
  }
});
$("#owner-forgot-password").addEventListener("click", async () => {
  const email = $("#owner-auth-email").value.trim();
  if (!email) {
    message("Enter your account email above first, then choose password recovery.", "error");
    return;
  }
  const button = $("#owner-forgot-password");
  button.disabled = true;
  message("Requesting a password reset email…");
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) {
      message(error.message, "error");
      return;
    }
    message("If an account exists for that email, a password reset link will be sent. Check your inbox and spam folder.", "success");
  } catch {
    message("The reset request could not be completed. Please try again.", "error");
  } finally {
    button.disabled = false;
  }
});
$("#owner-mode-toggle").addEventListener("click", () => {
  authMode = authMode === "signup" ? "signin" : "signup";
  $("#owner-auth-title").textContent = authMode === "signup" ? "Create your business account" : "Welcome back";
  authForm.querySelector("button[type=submit]").textContent = authMode === "signup" ? "Create account" : "Sign in";
  $("#owner-mode-toggle").textContent = authMode === "signup" ? "Already have an account? Sign in" : "Need an account? Create one";
  message("");
});
profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return showSignedOut();
  const fields = Object.fromEntries(new FormData(profileForm).entries());
  const payload = {
    owner_id: user.id,
    business_name: fields.business_name.trim(),
    category: fields.category,
    city: fields.city.trim(),
    state: fields.state.trim(),
    email: fields.email.trim(),
    website: fields.website.trim() || null,
    phone: fields.phone.trim() || null,
    description: fields.description.trim() || null
  };
  const { data: existing, error: lookupError } = await supabase.from("business_profiles")
    .select("id").eq("owner_id", user.id).maybeSingle();
  if (lookupError) return message("Could not check your saved listing. Run the database setup and try again.", "error");
  const editable = { ...payload };
  delete editable.owner_id;
  const result = existing
    ? await supabase.from("business_profiles").update(editable).eq("id", existing.id).select().single()
    : await supabase.from("business_profiles").insert(payload).select().single();
  if (result.error) return message(result.error.message, "error");
  await loadProfile(user);
  message("Your business details are saved and waiting for manual review. Saving does not make the listing public.", "success");
});
$("#owner-signout").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showSignedOut();
  message("You have signed out.");
});
const { data: { session } } = await supabase.auth.getSession();
if (session?.user) {
  showSignedIn(session.user);
  await loadProfile(session.user);
} else showSignedOut();
supabase.auth.onAuthStateChange((_event, sessionNow) => {
  if (!sessionNow?.user) showSignedOut();
});
