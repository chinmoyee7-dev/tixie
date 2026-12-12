import { mountPageHeader } from "./navigation.js";
import { currentUser, supabase } from "./supabase.js";

mountPageHeader("auth");

const pageUrl = new URL(location.href);
const title = document.querySelector("#account-title");
const description = document.querySelector("#account-description");
const modes = document.querySelector("#auth-modes");
const form = document.querySelector("#auth-form");
const email = form.elements.namedItem("email");
const password = form.elements.namedItem("password");
const submit = form.querySelector('[type="submit"]');
const resetLink = document.querySelector("#password-reset");
const actions = document.querySelector("#account-actions");
const continueLink = document.querySelector("#continue-link");
const signOut = document.querySelector("#sign-out");
const status = document.querySelector("#auth-status");

const authModes = {
  login: ["Log in to Tixie", "Open your private ticket gallery.", "Log in"],
  signup: ["Create your account", "Save your tickets and access them on other devices.", "Sign up"],
  reset: ["Reset your password", "Enter your account email to request a reset link.", "Send reset link"],
  update: ["Choose a new password", "Set a new password for your Tixie account.", "Save password"],
};
const modeParam = pageUrl.searchParams.get("mode");
const mode = Object.hasOwn(authModes, modeParam) ? modeParam : "login";

function continueTo() {
  const base = new URL("./", pageUrl);
  const fallback = new URL("gallery.html", base);
  try {
    const next = new URL(pageUrl.searchParams.get("next") ?? "", base);
    const pages = ["create.html", "ticket.html", "gallery.html"].map((page) => new URL(page, base).pathname);
    return next.origin === base.origin && pages.includes(next.pathname) ? next : fallback;
  } catch {
    return fallback;
  }
}

function authUrl(nextMode) {
  const url = new URL("auth.html", pageUrl);
  if (nextMode !== "login") url.searchParams.set("mode", nextMode);
  const next = continueTo();
  url.searchParams.set("next", next.pathname + next.search);
  return url.href;
}

function showForm(selected) {
  [title.textContent, description.textContent, submit.textContent] = authModes[selected];
  email.disabled = selected === "update";
  email.closest("label").hidden = email.disabled;
  password.disabled = selected === "reset";
  password.closest("label").hidden = password.disabled;
  password.autocomplete = selected === "login" ? "current-password" : "new-password";
  if (["signup", "update"].includes(selected)) password.minLength = 8;
  else password.removeAttribute("minlength");
  form.hidden = false;
  modes.hidden = selected === "update";
  resetLink.hidden = selected !== "login";
  resetLink.href = authUrl("reset");
  for (const link of modes.querySelectorAll("[data-mode]")) {
    link.href = authUrl(link.dataset.mode);
    if (link.dataset.mode === selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

function showAccount(user) {
  title.textContent = "Your Tixie account";
  description.textContent = `Signed in as ${user.email}.`;
  continueLink.href = continueTo().href;
  actions.hidden = false;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submit.disabled = true;
  status.textContent = "";
  const credentials = { email: email.value.trim(), password: password.value };
  try {
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        ...credentials,
        options: { emailRedirectTo: authUrl("login") },
      });
      if (error) throw error;
      if (data.session) location.assign(continueTo());
      else status.textContent = "Check your email for a link to confirm your account.";
    } else if (mode === "reset") {
      const { error } = await supabase.auth.resetPasswordForEmail(credentials.email, { redirectTo: authUrl("update") });
      if (error) throw error;
      status.textContent = "If an account exists for this address, a reset link is on its way.";
    } else if (mode === "update") {
      const { error } = await supabase.auth.updateUser({ password: credentials.password });
      if (error) throw error;
      location.assign(continueTo());
    } else {
      const { error } = await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      location.assign(continueTo());
    }
  } catch (error) {
    status.textContent = error.code === "email_address_not_authorized"
      ? "Account emails are currently limited to the Tixie project team."
      : error.message || "The request could not be completed. Try again.";
  } finally {
    submit.disabled = false;
  }
});

signOut.addEventListener("click", async () => {
  signOut.disabled = true;
  try {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
    location.assign(authUrl("login"));
  } catch {
    status.textContent = "You couldn't be logged out. Try again.";
    signOut.disabled = false;
  }
});

async function initializeAccount() {
  if (!supabase) {
    status.textContent = "Accounts are unavailable because Supabase isn't configured.";
    return;
  }
  const callback = new URLSearchParams(pageUrl.hash.slice(1));
  const callbackFailed = callback.has("error") || pageUrl.searchParams.has("error");
  const user = await currentUser();
  if (callbackFailed || (mode === "update" && !user)) {
    status.textContent = "This email link is invalid or expired. Request a new link.";
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    if (mode === "update") {
      modes.hidden = false;
      resetLink.hidden = false;
      resetLink.href = authUrl("reset");
      return;
    }
  }
  if (mode === "update") showForm(mode);
  else if (user) showAccount(user);
  else showForm(mode);
}

initializeAccount().catch(() => {
  status.textContent = "The account page couldn't connect. Reload and try again.";
});
