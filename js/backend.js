/* =========================================================================
   Scarlet FX Studio — backend (Supabase: accounts, custom requests, photos)
   Everything the pages need from the server goes through `Backend`.
   If js/config.js is empty, Backend.enabled is false and the site runs as
   a preview.
   ========================================================================= */

const Backend = (() => {
  "use strict";

  const config = typeof BACKEND !== "undefined" ? BACKEND : {};
  const enabled = Boolean(config.url && config.key && window.supabase?.createClient);
  const sb = enabled
    ? window.supabase.createClient(config.url, config.key, {
        auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
      })
    : null;

  const BUCKET = "request-photos";
  const MAX_PHOTOS = 10;
  const MAX_PHOTO_MB = 10;

  // Where email links (confirm account, reset password) bring people back to.
  const siteUrl = () => location.origin + location.pathname;

  const state = { user: null, profile: null };
  const listeners = new Set();
  let notice = null;         // one-off message to show after an email link
  let goTo = null;           // page to open after an email link

  const emit = () => listeners.forEach((fn) => fn(state));

  async function loadProfile() {
    if (!state.user) { state.profile = null; return; }
    const { data } = await sb.from("profiles").select("*").eq("id", state.user.id).maybeSingle();
    state.profile = data || null;
  }

  // Friendlier wording for the errors people actually see.
  function friendly(error) {
    const msg = error?.message || String(error || "Something went wrong.");
    const map = [
      [/invalid login credentials/i, "Wrong email or password."],
      [/email not confirmed/i, "Please confirm your email first. Check your inbox (and spam folder)."],
      [/user already registered/i, "An account with this email already exists. Try signing in."],
      [/password should be at least/i, "The password must be at least 8 characters."],
      [/new password should be different/i, "The new password must be different from the old one."],
      [/rate limit|too many requests|security purposes/i, "Too many attempts. Please wait a minute and try again."],
      [/failed to fetch|network/i, "Connection problem. Please check your internet and try again."],
      [/expired|invalid.*(token|otp|link)|otp/i, "This link has expired or was already used. Please request a new one."],
    ];
    for (const [re, text] of map) if (re.test(msg)) return text;
    return msg;
  }

  const unwrap = ({ data, error }) => { if (error) throw new Error(friendly(error)); return data; };

  /* ---------- start-up: handle links from emails ---------- */

  async function init() {
    if (!enabled) return;
    subscribe();
    const q = new URLSearchParams(location.search);
    const tokenHash = q.get("token_hash");
    const type = q.get("type");
    const hadCode = q.has("code");
    const linkError = q.get("error_description");

    if (tokenHash && type) {
      const { error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) {
        notice = { kind: "error", text: friendly(error) };
        goTo = "#/profile";
      } else if (type === "recovery") {
        goTo = "#/reset-password";
      } else {
        notice = { kind: "ok", text: type === "email_change" ? "Your new email is confirmed." : "Your email is confirmed. Welcome to Scarlet FX Studio!" };
        goTo = "#/profile";
      }
    } else if (linkError) {
      notice = { kind: "error", text: friendly(linkError) };
      goTo = "#/profile";
    }

    const { data } = await sb.auth.getSession();
    state.user = data.session?.user || null;
    if (hadCode && !state.user && !notice) {
      notice = { kind: "ok", text: "Your email is confirmed. Please sign in." };
      goTo = "#/profile";
    }
    await loadProfile();

    // Remove the one-time codes from the address bar.
    if (tokenHash || hadCode || linkError) {
      history.replaceState(null, "", location.pathname + (goTo || location.hash || "#/"));
    }
  }

  function subscribe() {
    sb.auth.onAuthStateChange((event, session) => {
      // Don't call Supabase directly inside this callback (it can lock up).
      setTimeout(async () => {
        const user = session?.user || null;
        if (event === "PASSWORD_RECOVERY") goTo = "#/reset-password";
        const changed = (user?.id || null) !== (state.user?.id || null);
        state.user = user;
        if (changed || event === "USER_UPDATED") await loadProfile();
        if (changed || event === "PASSWORD_RECOVERY") emit();
      }, 0);
    });
  }

  const ready = init().catch((e) => console.error("Backend start-up failed:", e));

  /* ---------- accounts ---------- */

  async function signUp({ name, email, password }) {
    const data = unwrap(await sb.auth.signUp({
      email, password,
      options: { data: { full_name: name }, emailRedirectTo: siteUrl() },
    }));
    // Supabase hides whether an email is already used; an empty identities
    // list means the account already exists.
    if (data.user && data.user.identities?.length === 0) {
      throw new Error("An account with this email already exists. Try signing in.");
    }
    return { needsConfirm: !data.session };
  }

  const signIn = async ({ email, password }) =>
    unwrap(await sb.auth.signInWithPassword({ email, password }));

  const resendConfirmation = async (email) =>
    unwrap(await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: siteUrl() } }));

  const sendPasswordReset = async (email) =>
    unwrap(await sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() }));

  const updatePassword = async (password) => unwrap(await sb.auth.updateUser({ password }));

  async function signOut() {
    await sb.auth.signOut();
    state.user = null; state.profile = null;
    emit();
  }

  async function updateProfile({ full_name, phone }) {
    unwrap(await sb.from("profiles").update({ full_name, phone }).eq("id", state.user.id));
    await loadProfile();
  }

  /* ---------- custom requests ---------- */

  const safeName = (name) =>
    name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").slice(-80) || "photo";

  function checkPhotos(files) {
    if (files.length > MAX_PHOTOS) return `Please attach at most ${MAX_PHOTOS} photos.`;
    const big = files.find((f) => f.size > MAX_PHOTO_MB * 1024 * 1024);
    if (big) return `“${big.name}” is larger than ${MAX_PHOTO_MB} MB.`;
    const notImage = files.find((f) => f.type && !f.type.startsWith("image/"));
    if (notImage) return `“${notImage.name}” is not an image.`;
    return "";
  }

  async function submitRequest(fields, files = []) {
    const id = crypto.randomUUID();
    const folder = state.user?.id || "guest";
    const photos = [];
    for (const [i, file] of files.entries()) {
      const path = `${folder}/${id}/${i + 1}-${safeName(file.name)}`;
      unwrap(await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type || "image/jpeg" }));
      photos.push(path);
    }
    unwrap(await sb.from("custom_requests").insert({ id, ...fields, photos }));
    return id;
  }

  const myRequests = async () =>
    unwrap(await sb.from("custom_requests")
      .select("id, client_type, piece_type, needed_by, message, product_id, photos, status, created_at")
      .eq("user_id", state.user.id)
      .order("created_at", { ascending: false }));

  /* ---------- admin ---------- */

  const allRequests = async () =>
    unwrap(await sb.from("custom_requests").select("*").order("created_at", { ascending: false }));

  const updateRequest = async (id, changes) =>
    unwrap(await sb.from("custom_requests").update(changes).eq("id", id));

  async function deleteRequest(request) {
    if (request.photos?.length) await sb.storage.from(BUCKET).remove(request.photos);
    unwrap(await sb.from("custom_requests").delete().eq("id", request.id));
  }

  async function photoUrls(paths) {
    if (!paths?.length) return [];
    const data = unwrap(await sb.storage.from(BUCKET).createSignedUrls(paths, 60 * 60));
    return data.map((d) => d.signedUrl).filter(Boolean);
  }

  const allClients = async () =>
    unwrap(await sb.from("profiles").select("*").order("created_at", { ascending: false }));

  /* ---------- products (shop + admin) ---------- */

  const PRODUCT_BUCKET = "product-photos";
  const MAX_PRODUCT_PHOTOS = 12;
  const productPhotoUrl = (path) => sb.storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl;

  // Same shape as the products in js/data.js, plus `images` (all photo URLs).
  function toProduct(row) {
    const images = (row.photos || []).map(productPhotoUrl);
    return { ...row, price: row.price == null ? null : Number(row.price), image: images[0] || "", images };
  }

  const shopProducts = async () =>
    unwrap(await sb.from("products").select("*").eq("published", true)
      .order("created_at", { ascending: false })).map(toProduct);

  const allProducts = async () =>
    unwrap(await sb.from("products").select("*").order("created_at", { ascending: false })).map(toProduct);

  // Make big photos smaller before upload (max 1800 px, WebP or JPEG).
  async function shrinkImage(file, max = 1800) {
    if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)) return file;
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
      bmp.close?.();
      const toBlob = (type, q) => new Promise((res) => canvas.toBlob(res, type, q));
      let blob = await toBlob("image/webp", 0.86);
      if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg", 0.88);
      return blob && blob.size < file.size ? blob : file;
    } catch { return file; }
  }

  async function uploadProductPhoto(productId, file, n) {
    const blob = await shrinkImage(file);
    const ext = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif" }[blob.type] || "jpg";
    const path = `${productId}/${Date.now()}-${n}.${ext}`;
    unwrap(await sb.storage.from(PRODUCT_BUCKET).upload(path, blob, { contentType: blob.type || "image/jpeg" }));
    return path;
  }

  async function removeProductPhotos(paths) {
    if (paths?.length) await sb.storage.from(PRODUCT_BUCKET).remove(paths);
  }

  const insertProduct = async (row) => unwrap(await sb.from("products").insert(row));

  const updateProduct = async (id, changes) =>
    unwrap(await sb.from("products").update(changes).eq("id", id));

  async function deleteProduct(product) {
    unwrap(await sb.from("products").delete().eq("id", product.id));
    await removeProductPhotos(product.photos);
  }

  return {
    enabled, ready, state,
    get isAdmin() { return state.profile?.role === "admin"; },
    onChange: (fn) => listeners.add(fn),
    takeNotice() { const n = notice; notice = null; return n; },
    takeRedirect() { const g = goTo; goTo = null; return g; },
    MAX_PHOTOS, checkPhotos,
    signUp, signIn, resendConfirmation, sendPasswordReset, updatePassword, signOut, updateProfile,
    submitRequest, myRequests,
    allRequests, updateRequest, deleteRequest, photoUrls, allClients,
    MAX_PRODUCT_PHOTOS, shopProducts, allProducts, uploadProductPhoto, removeProductPhotos,
    insertProduct, updateProduct, deleteProduct,
  };
})();
