import { createClient } from "./utils/supabase/client.js";

const supabase = createClient();
const bucket = "naturelinks-media";
const maxPdfSize = 20 * 1024 * 1024;
const maxImageSize = 10 * 1024 * 1024;
const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];

const loginDialog = document.getElementById("admin-login-dialog");
const loginButton = document.getElementById("admin-login-open");
const loginLabel = loginButton.querySelector(".admin-login-btn__label");
const loginForm = document.getElementById("admin-login-form");
const loginEmail = document.getElementById("admin-email");
const loginPassword = document.getElementById("admin-password");
const loginSubmit = document.getElementById("admin-login-submit");
const loginStatus = document.getElementById("admin-login-status");
const logoutButton = document.getElementById("admin-logout");
const dashboard = document.getElementById("admin-dashboard");
const dashboardName = document.getElementById("admin-dashboard-name");
const openPdfUpload = document.getElementById("admin-open-pdf");
const openImageUpload = document.getElementById("admin-open-image");
const researchPdfActions = document.getElementById("research-pdf-actions");
const researchPdfOpen = document.getElementById("research-pdf-open");
const pdfForm = document.getElementById("admin-pdf-form");
const pdfTitle = document.getElementById("research-pdf-title");
const pdfFile = document.getElementById("research-pdf-file");
const pdfSubmit = document.getElementById("research-pdf-submit");
const pdfProgress = document.getElementById("research-pdf-progress");
const pdfStatus = document.getElementById("research-pdf-status");
const imageForm = document.getElementById("admin-image-form");
const imageSpecies = document.getElementById("species-image-target");
const imageFile = document.getElementById("species-image-file");
const imageSubmit = document.getElementById("species-image-submit");
const imageProgress = document.getElementById("species-image-progress");
const imageStatus = document.getElementById("species-image-status");
const uploadedResearch = document.getElementById("uploaded-research-downloads");
const uploadedResearchStatus = document.getElementById("uploaded-research-status");

let currentUser = null;

function showStatus(element, message, isError) {
  element.textContent = message;
  element.hidden = false;
  element.setAttribute("role", isError ? "alert" : "status");
}

function getErrorMessage(error) {
  return error && error.message ? error.message : "Unexpected Supabase error.";
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function isAdmin(user) {
  return Boolean(user && user.app_metadata && user.app_metadata.role === "admin");
}

function updateAuthUi(user) {
  currentUser = user;
  const admin = isAdmin(user);
  const displayName = user ? (user.email || user.user_metadata?.full_name || "Account") : "";

  dashboard.hidden = !admin;
  researchPdfActions.hidden = !admin;
  loginLabel.textContent = user ? displayName : "Admin Login";
  loginButton.setAttribute("aria-label", user ? displayName + " account" : "Administrator login");
  dashboardName.textContent = admin ? displayName : "";
  loginForm.hidden = Boolean(user);
  logoutButton.hidden = !user;

  if (admin) {
    showStatus(loginStatus, "Signed in as " + displayName + ".", false);
  } else if (user) {
    showStatus(loginStatus, "Signed in as " + displayName + ". Administrator upload access is not assigned to this account.", false);
  } else {
    loginStatus.hidden = true;
  }

  if (!admin) {
    pdfForm.hidden = true;
    imageForm.hidden = true;
    openPdfUpload.classList.remove("is-active");
    openImageUpload.classList.remove("is-active");
  }
  openPdfUpload.setAttribute("aria-expanded", String(admin && !pdfForm.hidden));
  openImageUpload.setAttribute("aria-expanded", String(admin && !imageForm.hidden));
  researchPdfOpen.setAttribute("aria-expanded", String(admin && !pdfForm.hidden));
}

function setUploadOption(active) {
  if (!isAdmin(currentUser)) return;

  const showPdf = active === "pdf" && pdfForm.hidden;
  const showImage = active === "image" && imageForm.hidden;
  pdfForm.hidden = !showPdf;
  imageForm.hidden = !showImage;
  openPdfUpload.classList.toggle("is-active", showPdf);
  openImageUpload.classList.toggle("is-active", showImage);
  openPdfUpload.setAttribute("aria-expanded", String(showPdf));
  openImageUpload.setAttribute("aria-expanded", String(showImage));
  researchPdfOpen.setAttribute("aria-expanded", String(showPdf));
  if (showPdf) {
    pdfForm.scrollIntoView({ behavior: "smooth", block: "center" });
    pdfTitle.focus({ preventScroll: true });
  }
  if (showImage) imageSpecies.focus();
}

async function loadUploadedResearch() {
  uploadedResearch.replaceChildren();
  showStatus(uploadedResearchStatus, "Loading uploaded research…", false);
  try {
    const { data: records, error } = await supabase
      .from("research_pdfs")
      .select("title, storage_path, created_at")
      .order("created_at", { ascending: false });
    if (error) throw error;

    records.forEach((record) => {
      const { data } = supabase.storage.from(bucket).getPublicUrl(record.storage_path);
      const link = document.createElement("a");
      link.className = "download";
      link.href = data.publicUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const details = document.createElement("span");
      details.style.cssText = "display:flex;align-items:center;gap:.75rem";
      const icon = document.createElement("span");
      icon.className = "download__icon";
      icon.textContent = "⬇";
      const label = document.createElement("span");
      const title = document.createElement("span");
      title.textContent = record.title;
      const meta = document.createElement("span");
      meta.className = "download__meta";
      meta.textContent = "PDF";
      label.append(title, meta);
      details.append(icon, label);
      const open = document.createElement("span");
      open.setAttribute("aria-hidden", "true");
      open.textContent = "↗";
      link.append(details, open);
      uploadedResearch.append(link);
    });

    if (records.length) uploadedResearchStatus.hidden = true;
    else showStatus(uploadedResearchStatus, "No research PDFs have been uploaded yet.", false);
  } catch (error) {
    showStatus(uploadedResearchStatus, "Could not load uploaded PDFs. Check the Supabase table and read policies.", true);
    console.error("Supabase research PDF listing failed.", error);
  }
}

async function loadSpeciesImageOverrides() {
  try {
    const { data: files, error } = await supabase.storage
      .from(bucket)
      .list("species-images", { limit: 100 });
    if (error) throw error;

    const overrides = {};
    files.forEach((file) => {
      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl("species-images/" + file.name);
      const url = new URL(data.publicUrl);
      url.searchParams.set("v", file.updated_at || file.created_at || String(Date.now()));
      overrides[file.name] = url.href;
    });
    window.dispatchEvent(new CustomEvent("naturelinks:species-image-overrides", { detail: overrides }));
  } catch (error) {
    console.error("Supabase species image listing failed.", error);
  }
}

loginButton.addEventListener("click", () => {
  loginDialog.showModal();
  if (!currentUser) loginEmail.focus();
});

document.getElementById("admin-login-close").addEventListener("click", () => loginDialog.close());
loginDialog.addEventListener("click", (event) => {
  if (event.target === loginDialog) loginDialog.close();
});

openPdfUpload.addEventListener("click", () => setUploadOption("pdf"));
openImageUpload.addEventListener("click", () => setUploadOption("image"));
researchPdfOpen.addEventListener("click", () => setUploadOption("pdf"));

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginSubmit.disabled = true;
  loginStatus.hidden = true;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: loginEmail.value.trim(),
      password: loginPassword.value
    });
    if (error) throw error;

    updateAuthUi(data.user);
    loginForm.reset();
    loginDialog.close();
    if (isAdmin(data.user)) dashboard.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    showStatus(loginStatus, "Sign-in failed: " + getErrorMessage(error), true);
    console.error("Supabase administrator sign-in failed.", error);
  } finally {
    loginSubmit.disabled = false;
  }
});

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    loginDialog.close();
  } catch (error) {
    showStatus(loginStatus, "Sign-out failed: " + getErrorMessage(error), true);
    console.error("Supabase sign-out failed.", error);
  } finally {
    logoutButton.disabled = false;
  }
});

pdfForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = pdfFile.files[0];
  const title = pdfTitle.value.trim();
  if (!isAdmin(currentUser)) {
    showStatus(pdfStatus, "Sign in with an administrator account before uploading.", true);
    return;
  }
  if (!title) {
    showStatus(pdfStatus, "Enter a title for this research PDF.", true);
    return;
  }
  if (!file || !/\.pdf$/i.test(file.name) || !file.size || file.size > maxPdfSize) {
    showStatus(pdfStatus, "Choose a non-empty PDF no larger than 20 MB.", true);
    return;
  }
  try {
    if (await file.slice(0, 5).text() !== "%PDF-") {
      showStatus(pdfStatus, "The selected file does not appear to be a PDF.", true);
      return;
    }
  } catch (error) {
    showStatus(pdfStatus, "Could not read the selected PDF.", true);
    console.error("Could not read selected PDF.", error);
    return;
  }

  pdfSubmit.disabled = true;
  pdfProgress.hidden = false;
  pdfStatus.hidden = true;
  const storagePath = "research/" + crypto.randomUUID() + ".pdf";
  try {
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(storagePath, file, { contentType: "application/pdf", upsert: false });
    if (uploadError) throw uploadError;

    const { error: recordError } = await supabase
      .from("research_pdfs")
      .insert({ title, storage_path: storagePath });
    if (recordError) {
      const { error: cleanupError } = await supabase.storage.from(bucket).remove([storagePath]);
      if (cleanupError) console.error("Could not clean up an unlisted research PDF.", cleanupError);
      throw recordError;
    }

    pdfForm.reset();
    showStatus(pdfStatus, "PDF uploaded and published in Research Hub.", false);
    await loadUploadedResearch();
  } catch (error) {
    showStatus(pdfStatus, "PDF upload failed: " + getErrorMessage(error), true);
    console.error("Supabase PDF upload failed.", error);
  } finally {
    pdfSubmit.disabled = false;
    pdfProgress.hidden = true;
  }
});

imageForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = imageFile.files[0];
  const speciesId = imageSpecies.value;
  const speciesName = imageSpecies.selectedOptions[0]?.textContent || "";
  if (!isAdmin(currentUser)) {
    showStatus(imageStatus, "Sign in with an administrator account before uploading.", true);
    return;
  }
  if (!speciesId) {
    showStatus(imageStatus, "Select an existing Flora or Fauna entry.", true);
    return;
  }
  if (!file || !allowedImageTypes.includes(file.type) || !file.size || file.size > maxImageSize) {
    showStatus(imageStatus, "Choose a JPG, PNG, or WebP image no larger than 10 MB.", true);
    return;
  }

  imageSubmit.disabled = true;
  imageProgress.hidden = false;
  imageStatus.hidden = true;
  try {
    const { error } = await supabase.storage
      .from(bucket)
      .upload("species-images/" + speciesId, file, {
        contentType: file.type,
        upsert: true
      });
    if (error) throw error;

    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl("species-images/" + speciesId);
    const imageUrl = new URL(data.publicUrl);
    imageUrl.searchParams.set("v", String(Date.now()));
    window.dispatchEvent(new CustomEvent("naturelinks:species-image-overrides", {
      detail: { [speciesId]: imageUrl.href }
    }));

    imageForm.reset();
    showStatus(imageStatus, "Image updated on the Flora & Fauna card for " + speciesName + ".", false);
  } catch (error) {
    showStatus(imageStatus, "Image upload failed: " + getErrorMessage(error), true);
    console.error("Supabase species image upload failed.", error);
  } finally {
    imageSubmit.disabled = false;
    imageProgress.hidden = true;
  }
});

const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
  updateAuthUi(session?.user || null);
});

supabase.auth.getSession().then(({ data, error }) => {
  if (error) throw error;
  updateAuthUi(data.session?.user || null);
}).catch((error) => {
  showStatus(loginStatus, "Could not restore the Supabase session: " + getErrorMessage(error), true);
  console.error("Supabase session restore failed.", error);
});

loadUploadedResearch();
loadSpeciesImageOverrides();

window.addEventListener("pagehide", () => authListener.subscription.unsubscribe(), { once: true });
