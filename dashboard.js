/* =====================================================
   MAKLUBO.COM - SELLER DASHBOARD
===================================================== */

/* 1. SUPABASE CONFIGURATION */

const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);


/* 2. GLOBAL VARIABLES */

let currentUser = null;
let sellerProfile = null;

let products = [];
let orders = [];
let totalShopViews = 0;

let sellerSubscription = null;
let latestPaymentSubmission = null;
let subscriptionCountdownTimer = null;

const $ = id => document.getElementById(id);

const productForm = $("productForm");
const productFormPanel = $("productFormPanel");
const productsTable = $("productsTable");
const ordersTable = $("ordersTable");


/* Dashboard table pagination */
const DASHBOARD_PAGE_SIZE = 25;
let productRowsVisible = DASHBOARD_PAGE_SIZE;
let orderRowsVisible = DASHBOARD_PAGE_SIZE;

function renderDashboardPager(table, pagerId, total, visible, onMore) {
    let pager = document.getElementById(pagerId);
    if (!pager) {
        pager = document.createElement("div");
        pager.id = pagerId;
        pager.className = "dashboard-table-pager";
        const host = table.parentElement;
        host.insertAdjacentElement("afterend", pager);
    }

    const remaining = Math.max(0, total - visible);
    pager.innerHTML = remaining > 0
        ? `<span>Showing ${visible.toLocaleString()} of ${total.toLocaleString()}</span><button type="button" class="dashboard-load-more">Load more</button>`
        : `<span>Showing ${visible.toLocaleString()} of ${total.toLocaleString()}</span>`;

    const button = pager.querySelector("button");
    if (button) button.addEventListener("click", onMore);
}

/* 3. HELPERS */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

function slugify(value) {
    return String(value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function showMessage(message) {
    alert(message);
}

function formatPrice(price, currency = "LRD") {
    const normalizedCurrency = String(currency || "LRD").trim().toUpperCase();
    const symbol = normalizedCurrency === "USD" ? "$" : "L$";

    return symbol + Number(price || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function getCurrency() {
    return $("productCurrency")?.value || "LRD";
}

function setButtonLoading(button, loading, text = "Please wait...") {
    if (!button) return;

    if (loading) {
        if (!button.dataset.originalText) {
            button.dataset.originalText = button.textContent;
        }

        button.disabled = true;
        button.textContent = text;
    } else {
        button.disabled = false;
        button.textContent = button.dataset.originalText || "Save";
        delete button.dataset.originalText;
    }
}


/* 4. AUTHENTICATION */

async function checkAuthentication() {
    const { data, error } = await db.auth.getSession();

    if (error) {
        console.error("Authentication error:", error);
        showMessage("Unable to check your login session.");
        return false;
    }

    if (!data.session) {
        window.location.href = "login.html";
        return false;
    }

    currentUser = data.session.user;
    return true;
}

async function logout() {
    const button = $("logoutBtn");

    if (button) {
        button.disabled = true;
        button.textContent = "Logging out...";
    }

    const { error } = await db.auth.signOut();

    if (error) {
        console.error(error);
        showMessage("Logout failed: " + error.message);

        if (button) {
            button.disabled = false;
            button.textContent = "↪ Log Out";
        }

        return;
    }

    window.location.href = "login.html";
}


/* 5. SELLER PROFILE */

async function loadSellerProfile() {
    const { data, error } = await db
        .from("sellers")
        .select("*")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Seller profile error:", error);
        showMessage("Could not load seller profile. Check Supabase permissions.");
        return false;
    }

    if (data) {
        sellerProfile = data;
        displaySellerInfo();
        return true;
    }

    const metadata = currentUser.user_metadata || {};

    const name =
        metadata.name ||
        metadata.full_name ||
        currentUser.email?.split("@")[0] ||
        "Seller";

    const shopName = metadata.shop_name || name + "'s Shop";

    const shopSlug =
        metadata.shop_slug ||
        slugify(shopName) + "-" + currentUser.id.slice(0, 6);

    const newProfile = {
        id: currentUser.id,
        name,
        phone: metadata.phone || "",
        shop_name: shopName,
        shop_slug: shopSlug,
        location: metadata.location || ""
    };

    const { data: created, error: createError } = await db
        .from("sellers")
        .upsert(newProfile, { onConflict: "id" })
        .select()
        .single();

    if (createError) {
        console.error(createError);
        showMessage("Your seller profile could not be created. Check sellers table permissions.");
        return false;
    }

    sellerProfile = created;
    displaySellerInfo();
    return true;
}

function displaySellerInfo() {
    if (!sellerProfile) return;

    const name = sellerProfile.name || sellerProfile.shop_name || "Seller";

    if ($("welcomeName")) $("welcomeName").textContent = name;
    if ($("settingsShopName")) $("settingsShopName").value = sellerProfile.shop_name || "";
    if ($("settingsPhone")) $("settingsPhone").value = sellerProfile.phone || "";
    if ($("settingsLocation")) $("settingsLocation").value = sellerProfile.location || "";
    if ($("settingsSlug")) $("settingsSlug").value = sellerProfile.shop_slug || "";

    if ($("sellerProfileName")) $("sellerProfileName").value = sellerProfile.name || "";
    if ($("sellerProfileBio")) $("sellerProfileBio").value = sellerProfile.bio || "";
    if ($("sellerProfilePreview")) $("sellerProfilePreview").src = sellerProfile.profile_photo_url || "https://placehold.co/120x120?text=Your+Photo";
    updateShopLink();
}


/* 6. SHOP LINK */

function getShopURL() {
    if (!sellerProfile?.shop_slug) return "";

    return new URL(
        "shop.html?slug=" + encodeURIComponent(sellerProfile.shop_slug),
        window.location.href
    ).href;
}

function updateShopLink() {
    const link = getShopURL();

    if ($("shopLinkText")) {
        $("shopLinkText").textContent = link || "Save your shop settings to create a link.";
    }
}

async function copyShopLink() {
    const link = getShopURL();

    if (!link) {
        showMessage("Your shop link is not ready yet.");
        return;
    }

    try {
        await navigator.clipboard.writeText(link);
        showMessage("Shop link copied!");
    } catch {
        prompt("Copy your shop link:", link);
    }
}


/* 7. SHOP SETTINGS */

async function saveShopSettings(event) {
    event.preventDefault();
    if (!currentUser) return;

    const shopName = $("settingsShopName").value.trim();
    const phone = $("settingsPhone").value.trim();
    const location = $("settingsLocation").value.trim();

    let shopSlug = slugify($("settingsSlug").value);

    if (!shopSlug) shopSlug = slugify(shopName);

    if (!shopName || !phone || !location || !shopSlug) {
        showMessage("Please complete all shop settings.");
        return;
    }

    const update = {
        id: currentUser.id,
        name: sellerProfile?.name ||
            currentUser.user_metadata?.name ||
            currentUser.email?.split("@")[0] ||
            "Seller",
        shop_name: shopName,
        phone,
        location,
        shop_slug: shopSlug
    };

    const { data, error } = await db
        .from("sellers")
        .upsert(update, { onConflict: "id" })
        .select()
        .single();

    if (error) {
        console.error(error);
        showMessage("Could not save shop settings: " + error.message);
        return;
    }

    sellerProfile = data;
    displaySellerInfo();
    showMessage("Shop settings saved successfully.");
}

if ($("shopSettingsForm")) {
    $("shopSettingsForm").addEventListener("submit", saveShopSettings);
}

let selectedSellerProfilePhoto = null;
if ($("sellerProfilePhoto")) $("sellerProfilePhoto").addEventListener("change", event => {
    const file = event.target.files?.[0];
    selectedSellerProfilePhoto = null;
    if (!file) return;
    if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 3*1024*1024) {
        showMessage("Choose a JPG, PNG, or WebP photo no larger than 3MB.");
        event.target.value = "";
        return;
    }
    selectedSellerProfilePhoto = file;
    $("sellerProfilePreview").src = URL.createObjectURL(file);
});
async function saveSellerProfile(event) {
    event.preventDefault();

    const message = $("sellerProfileMessage");
    const button = $("saveSellerProfileBtn");
    const displayName = $("sellerProfileName")?.value.trim() || "";
    const bio = $("sellerProfileBio")?.value.trim() || "";

    if (!currentUser) {
        if (message) message.textContent = "Your login session has expired. Please sign in again.";
        return;
    }
    if (!displayName) {
        if (message) message.textContent = "Please enter the name buyers should see.";
        $("sellerProfileName")?.focus();
        return;
    }
    if (bio.length > 500) {
        if (message) message.textContent = "Your description must be 500 characters or fewer.";
        return;
    }

    if (button) { button.disabled = true; button.textContent = "Saving profile..."; }
    if (message) message.textContent = "Saving your seller profile...";

    let uploadedPath = null;
    try {
        // Ensure the seller row exists before updating it.
        if (!sellerProfile) {
            const loaded = await loadSellerProfile();
            if (!loaded || !sellerProfile) throw new Error("Your seller account could not be loaded. Refresh and try again.");
        }

        let photoUrl = sellerProfile.profile_photo_url || null;
        if (selectedSellerProfilePhoto) {
            const extension = selectedSellerProfilePhoto.type === "image/png" ? "png" :
                selectedSellerProfilePhoto.type === "image/webp" ? "webp" : "jpg";
            uploadedPath = currentUser.id + "/" + Date.now() + "." + extension;

            const { error: uploadError } = await db.storage.from("seller-profiles").upload(
                uploadedPath,
                selectedSellerProfilePhoto,
                { cacheControl: "3600", upsert: false, contentType: selectedSellerProfilePhoto.type }
            );
            if (uploadError) throw new Error("Photo upload failed: " + uploadError.message);

            photoUrl = db.storage.from("seller-profiles").getPublicUrl(uploadedPath).data.publicUrl;
        }

        // Do not request a returned row here; the seller's own UPDATE policy is sufficient.
        const { error: updateError } = await db.from("sellers").update({
            name: displayName,
            bio: bio,
            profile_photo_url: photoUrl
        }).eq("id", currentUser.id);

        if (updateError) throw new Error("Profile update failed: " + updateError.message);

        const oldPhotoUrl = sellerProfile.profile_photo_url;
        sellerProfile = {
            ...sellerProfile,
            name: displayName,
            bio: bio,
            profile_photo_url: photoUrl
        };
        selectedSellerProfilePhoto = null;
        if ($("sellerProfilePhoto")) $("sellerProfilePhoto").value = "";
        displaySellerInfo();

        if (message) message.textContent = "Saved successfully. Your public shop profile has been updated.";

        if (uploadedPath && oldPhotoUrl) {
            try {
                const marker = "/storage/v1/object/public/seller-profiles/";
                const oldPath = decodeURIComponent(oldPhotoUrl.split(marker)[1] || "");
                if (oldPath && oldPath.startsWith(currentUser.id + "/")) {
                    await db.storage.from("seller-profiles").remove([oldPath]);
                }
            } catch (cleanupError) {
                console.warn("Previous profile photo cleanup skipped:", cleanupError);
            }
        }
    } catch (error) {
        console.error("Seller profile save error:", error);
        if (uploadedPath) {
            try { await db.storage.from("seller-profiles").remove([uploadedPath]); } catch (_) {}
        }
        if (message) message.textContent = error.message || "Could not save your profile. Please try again.";
    } finally {
        if (button) { button.disabled = false; button.textContent = "Save Seller Profile"; }
    }
}
if ($("sellerProfileForm")) $("sellerProfileForm").addEventListener("submit",saveSellerProfile);


if ($("copyShopLink")) {
    $("copyShopLink").addEventListener("click", copyShopLink);
}


/* 7A. ADMIN DASHBOARD ACCESS */

async function loadAdminDashboardAccess() {
    const link = $("adminDashboardLink");

    if (!link || !currentUser) return;

    const { data, error } = await db
        .from("admin_users")
        .select("role")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.warn("Admin access check unavailable:", error.message);
        link.hidden = true;
        return;
    }

    link.hidden = !["super_admin", "admin"].includes(data?.role);
}


/* 8. PRODUCT INVENTORY */

function getInventoryType(productType) {
    if (productType === "sneakers") return "sneakers";
    if (productType === "clothing") return "clothing";
    return "standard";
}

function updateInventoryFields() {
    const productType = $("productType")?.value || "";

    const standardBox = $("standardStockBox");
    const sneakerBox = $("sneakerSizesBox");
    const clothingBox = $("clothingSizesBox");

    if (standardBox) standardBox.hidden = true;
    if (sneakerBox) sneakerBox.hidden = true;
    if (clothingBox) clothingBox.hidden = true;

    if (productType === "standard" && standardBox) standardBox.hidden = false;
    if (productType === "sneakers" && sneakerBox) sneakerBox.hidden = false;
    if (productType === "clothing" && clothingBox) clothingBox.hidden = false;
}

if ($("productType")) {
    $("productType").addEventListener("change", updateInventoryFields);
}

function updateCustomCategory() {
    const category = $("productCategory")?.value;
    const customBox = $("customCategoryBox");
    const customInput = $("customCategory");

    if (!customBox || !customInput) return;

    customBox.hidden = category !== "Other";
    customInput.required = category === "Other";
}

if ($("productCategory")) {
    $("productCategory").addEventListener("change", updateCustomCategory);
}

document.querySelectorAll(".product-size").forEach(checkbox => {
    checkbox.addEventListener("change", () => {
        const size = checkbox.value;
        const stockInput = document.querySelector(`.size-stock[data-size="${size}"]`);

        if (!stockInput) return;

        stockInput.disabled = !checkbox.checked;

        if (!checkbox.checked) stockInput.value = 0;
    });
});

function collectSizeStock() {
    const sizeStock = {};

    document.querySelectorAll(".product-size:checked").forEach(checkbox => {
        const size = checkbox.value;
        const input = document.querySelector(`.size-stock[data-size="${size}"]`);

        if (!input || input.value.trim() === "") {
            throw new Error("Enter a stock quantity for every selected size.");
        }

        const quantity = Number(input.value);

        if (!Number.isInteger(quantity) || quantity < 0) {
            throw new Error("Size stock quantities must be whole numbers of zero or more.");
        }

        if (quantity > 0) sizeStock[size] = quantity;
    });

    return sizeStock;
}


/* 9. PRODUCT IMAGE */

let selectedImageFile = null;
const MAX_SOURCE_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_STORED_IMAGE_SIZE = 1.8 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1600;

async function compressProductImage(file) {
    if (file.size <= MAX_STORED_IMAGE_SIZE) return file;

    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch (error) {
        throw new Error("This image could not be opened. Please choose another JPG, PNG, or WebP image.");
    }

    try {
        const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));

        const context = canvas.getContext("2d");
        if (!context) throw new Error("Image compression is not supported by this browser.");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        const encode = (quality, type = "image/webp") => new Promise(resolve => {
            canvas.toBlob(resolve, type, quality);
        });

        let blob = await encode(0.86);
        if (!blob) blob = await encode(0.82, "image/jpeg");
        if (!blob) throw new Error("Could not compress this image. Please try another photo.");

        for (const quality of [0.78, 0.70, 0.62, 0.54]) {
            if (blob.size <= MAX_STORED_IMAGE_SIZE) break;
            const next = await encode(quality, blob.type || "image/webp");
            if (!next) break;
            blob = next;
        }

        if (blob.size > MAX_STORED_IMAGE_SIZE) {
            throw new Error("This photo is still too large after compression. Please choose a smaller image.");
        }

        const extension = blob.type === "image/jpeg" ? "jpg" : "webp";
        return new File([blob], `product-${Date.now()}.${extension}`, {
            type: blob.type,
            lastModified: Date.now()
        });
    } finally {
        bitmap.close();
    }
}

if ($("productImage")) {
    $("productImage").addEventListener("change", async event => {
        const file = event.target.files[0];
        const preview = $("productImagePreview");
        selectedImageFile = null;

        if (!file) {
            if (preview) preview.removeAttribute("src");
            return;
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            showMessage("Please select a JPG, PNG, or WebP image.");
            event.target.value = "";
            return;
        }

        if (file.size > MAX_SOURCE_IMAGE_SIZE) {
            showMessage("Product photos must be 5MB or smaller.");
            event.target.value = "";
            return;
        }

        try {
            showMessage("Preparing and compressing your product photo...");
            selectedImageFile = await compressProductImage(file);
            if (preview) {
                if (preview.dataset.objectUrl) URL.revokeObjectURL(preview.dataset.objectUrl);
                const previewUrl = URL.createObjectURL(selectedImageFile);
                preview.src = previewUrl;
                preview.dataset.objectUrl = previewUrl;
            }
            const originalSize = (file.size / (1024 * 1024)).toFixed(2);
            const finalSize = (selectedImageFile.size / (1024 * 1024)).toFixed(2);
            showMessage(`Photo ready: ${originalSize}MB reduced to ${finalSize}MB.`);
        } catch (error) {
            selectedImageFile = null;
            event.target.value = "";
            showMessage(error.message || "Could not prepare this product photo.");
        }
    });
}

async function uploadProductImage(file) {
    if (!file || !currentUser) return null;

    const extension = file.type === "image/jpeg" ? "jpg" : "webp";
    const filePath = `${currentUser.id}/${Date.now()}.${extension}`;

    const { error } = await db.storage
        .from("product-photos")
        .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type
        });

    if (error) throw error;

    const { data } = db.storage.from("product-photos").getPublicUrl(filePath);
    return data.publicUrl;
}


/* 10. LOAD PRODUCTS */

async function loadProducts() {
    if (!currentUser) return;

    const { data, error } = await db
        .from("products")
        .select("*")
        .eq("seller_id", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Products loading error:", error);
        showMessage("Could not load products: " + error.message);
        return;
    }

    products = data || [];

    renderProducts();
    updateStatistics();
    renderAnalytics();
}


/* 11. RENDER PRODUCTS */

function getProductStock(product) {
    if (["sneakers", "clothing"].includes(product.inventory_type)) {
        return Object.values(product.size_stock || {}).reduce(
            (sum, quantity) => sum + Number(quantity || 0),
            0
        );
    }

    return Number(product.stock_quantity || 0);
}

function renderProducts() {
    if (!productsTable) return;

    const search = $("productSearch")?.value.toLowerCase().trim() || "";
    const filter = $("productFilter")?.value || "all";

    const filtered = products.filter(product => {
        const matchesSearch =
            String(product.name || "").toLowerCase().includes(search) ||
            String(product.category || "").toLowerCase().includes(search);

        const matchesFilter =
            filter === "all" ||
            (filter === "available" && product.available) ||
            (filter === "unavailable" && !product.available);

        return matchesSearch && matchesFilter;
    });

    const visible = filtered.slice(0, productRowsVisible);
    renderDashboardPager(productsTable, "productTablePager", filtered.length, visible.length, () => {
        productRowsVisible += DASHBOARD_PAGE_SIZE;
        renderProducts();
    });

    if (!filtered.length) {
        productsTable.innerHTML = `<tr><td colspan="6">No products found.</td></tr>`;
        return;
    }

    productsTable.innerHTML = visible.map(product => {
        const stock = getProductStock(product);
        const availability = product.available ? "Available" : "Unavailable";

        return `
            <tr>
                <td>${escapeHTML(product.name)}</td>
                <td>${escapeHTML(product.category || "Other")}</td>
                <td>${formatPrice(product.price, product.currency || "LRD")}</td>
                <td>${stock}</td>
                <td>${availability}</td>
                <td>
                    <button type="button" onclick="editProduct('${product.id}')">Edit</button>
                    <button type="button" onclick="toggleProductAvailability('${product.id}')">
                        ${product.available ? "Disable" : "Enable"}
                    </button>
                    <button type="button" onclick="deleteProduct('${product.id}')">Delete</button>
                </td>
            </tr>
        `;
    }).join("");
}

if ($("productSearch")) $("productSearch").addEventListener("input", () => { productRowsVisible = DASHBOARD_PAGE_SIZE; renderProducts(); });
if ($("productFilter")) $("productFilter").addEventListener("change", () => { productRowsVisible = DASHBOARD_PAGE_SIZE; renderProducts(); });


/* 12. PRODUCT FORM */

function showProductForm() {
    if (!productFormPanel) return;

    productFormPanel.hidden = false;
    productFormPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetProductForm() {
    if (!productForm) return;

    productForm.reset();

    if ($("productId")) $("productId").value = "";
    if ($("productAvailability")) $("productAvailability").value = "true";

    selectedImageFile = null;

    if ($("productImagePreview")) $("productImagePreview").removeAttribute("src");

    document.querySelectorAll(".product-size").forEach(checkbox => {
        checkbox.checked = false;
    });

    document.querySelectorAll(".size-stock").forEach(input => {
        input.value = 0;
        input.disabled = true;
    });

    updateInventoryFields();
    updateCustomCategory();
    if (sellerNotificationPoller) clearInterval(sellerNotificationPoller);
    sellerNotificationPoller = setInterval(loadSellerNotifications, 30000);
}

if ($("showProductForm")) $("showProductForm").addEventListener("click", showProductForm);

if ($("cancelProductForm")) {
    $("cancelProductForm").addEventListener("click", () => {
        resetProductForm();
        if (productFormPanel) productFormPanel.hidden = true;
    });
}


/* 13. SAVE PRODUCT */

async function saveProduct(event) {
    event.preventDefault();
    if (!currentUser) return;

    const button = $("saveProductBtn");
    setButtonLoading(button, true, "Saving product...");

    try {
        const productId = $("productId").value;
        const productType = getInventoryType($("productType").value);
        const name = $("productName").value.trim();
        const selectedCategory = $("productCategory").value;
        const customCategory = $("customCategory")?.value.trim();

        const category = selectedCategory === "Other" ? customCategory : selectedCategory;
        const price = Number($("productPrice").value);
        const currency = getCurrency();

        if (!name || !category || $("productPrice").value.trim() === "" ||
            !Number.isFinite(price) || price <= 0) {
            throw new Error("Enter a product name, category, and price greater than zero.");
        }

        let stockQuantity = 0;
        let sizeStock = {};

        if (productType === "standard") {
            stockQuantity = Number($("productStock").value || 0);

            if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
                throw new Error("Enter a valid stock quantity.");
            }
        } else {
            sizeStock = collectSizeStock();

            if (!Object.keys(sizeStock).length) {
                throw new Error("Select at least one size and enter a positive stock quantity.");
            }
        }

        const requestedAvailable = $("productAvailability").value === "true";
        const totalStock = productType === "standard"
            ? stockQuantity
            : Object.values(sizeStock).reduce((sum, quantity) => sum + quantity, 0);

        if (requestedAvailable && totalStock < 1) {
            throw new Error("A product must have at least one item in stock before it can be marked available.");
        }

        let photoURL = null;

        if (selectedImageFile) {
            photoURL = await uploadProductImage(selectedImageFile);
        } else if (productId) {
            photoURL = products.find(product => product.id === productId)?.photo_url || null;
        }

        const productData = {
            seller_id: currentUser.id,
            name,
            category,
            price,
            currency,
            description: $("productDescription").value.trim(),
            photo_url: photoURL,
            available: requestedAvailable,
            inventory_type: productType,
            stock_quantity: stockQuantity,
            size_stock: sizeStock
        };

        let query;

        if (productId) {
            query = db.from("products")
                .update(productData)
                .eq("id", productId)
                .eq("seller_id", currentUser.id);
        } else {
            query = db.from("products").insert(productData);
        }

        const { error } = await query;
        if (error) throw error;

        showMessage(productId ? "Product updated successfully." : "Product added successfully.");

        resetProductForm();

        if (productFormPanel) productFormPanel.hidden = true;

        await loadProducts();

    } catch (error) {
        console.error("Product save error:", error);
        showMessage(error.message || "Could not save product.");
    } finally {
        setButtonLoading(button, false);
    }
}

if (productForm) productForm.addEventListener("submit", saveProduct);


/* 14. EDIT PRODUCT */

window.editProduct = function(productId) {
    const product = products.find(item => item.id === productId);
    if (!product) return;

    showProductForm();

    $("productId").value = product.id;
    $("productName").value = product.name || "";
    $("productPrice").value = product.price || 0;
    $("productCurrency").value = product.currency || "LRD";
    $("productDescription").value = product.description || "";
    $("productAvailability").value = String(!!product.available);

    const standardCategories = [
        "Electronics", "Fashion", "Food", "Beauty",
        "Home & Living", "Health", "Accessories"
    ];

    if (standardCategories.includes(product.category)) {
        $("productCategory").value = product.category;
        $("customCategory").value = "";
    } else {
        $("productCategory").value = "Other";
        $("customCategory").value = product.category || "";
    }

    $("productType").value = product.inventory_type || "standard";

    updateInventoryFields();
    updateCustomCategory();

    $("productStock").value = product.stock_quantity || 0;

    document.querySelectorAll(".product-size").forEach(checkbox => {
        const size = checkbox.value;
        const quantity = Number(product.size_stock?.[size] || 0);

        checkbox.checked = quantity > 0;

        const input = document.querySelector(`.size-stock[data-size="${size}"]`);

        if (input) {
            input.disabled = !checkbox.checked;
            input.value = quantity;
        }
    });

    if ($("productImagePreview")) {
        if (product.photo_url) {
            $("productImagePreview").src = product.photo_url;
        } else {
            $("productImagePreview").removeAttribute("src");
        }
    }

    selectedImageFile = null;
};


/* 15. DELETE PRODUCT */

window.deleteProduct = async function(productId) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    const { error } = await db.from("products")
        .delete()
        .eq("id", productId)
        .eq("seller_id", currentUser.id);

    if (error) {
        showMessage("Could not delete product: " + error.message);
        return;
    }

    showMessage("Product deleted.");
    await loadProducts();
};


/* 16. TOGGLE AVAILABILITY */

window.toggleProductAvailability = async function(productId) {
    const product = products.find(item => item.id === productId);
    if (!product) return;

    const nextAvailability = !product.available;

    if (nextAvailability && getProductStock(product) < 1) {
        showMessage("Add stock before making this product available.");
        return;
    }

    const { error } = await db.from("products")
        .update({ available: nextAvailability })
        .eq("id", productId)
        .eq("seller_id", currentUser.id);

    if (error) {
        showMessage("Could not update product: " + error.message);
        return;
    }

    await loadProducts();
};


/* 16A. SELLER NOTIFICATIONS */
let sellerNotificationRows = [];
let sellerNotificationPoller = null;

function renderSellerNotifications() {
    const list = $("sellerNotificationsList");
    const unread = $("sellerUnreadCount");
    if (!list) return;
    const unreadCount = sellerNotificationRows.filter(item => !item.is_read).length;
    if (unread) unread.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    if (!sellerNotificationRows.length) {
        list.innerHTML = '<p style="margin:0;padding:12px 0;color:#718096;font-size:13px">You are all caught up. New orders and platform announcements will appear here.</p>';
        return;
    }
    list.innerHTML = sellerNotificationRows.map(item => {
        const isOrder = item.notification_type === "order";
        const date = item.created_at ? new Date(item.created_at).toLocaleString() : "";
        const title = escapeHTML(item.title || (isOrder ? "New order" : "maKlubo announcement"));
        const message = escapeHTML(item.message || "");
        const readButton = item.is_read ? "" : '<button type="button" data-notification-read="' + escapeHTML(item.id) + '" style="flex-shrink:0;border:1px solid #cbd9e9;background:#fff;color:#1756a9;border-radius:7px;padding:7px 9px;font-size:11px;font-weight:700;cursor:pointer">Mark read</button>';
        const newLabel = item.is_read ? "" : '<span style="font-size:10px;font-weight:700;color:#1756a9;background:#e4efff;padding:3px 7px;border-radius:20px">NEW</span>';
        return '<article style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:13px 10px;margin-top:8px;border:1px solid ' + (item.is_read ? "#e8edf3" : "#c9dcfb") + ';border-radius:10px;background:' + (item.is_read ? "#fff" : "#f5f9ff") + '">' +
          '<div style="min-width:0"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:13px;color:#1d2d43">' + (isOrder ? "🛍️ " : "📢 ") + title + '</strong>' + newLabel + '</div>' +
          '<p style="margin:6px 0;color:#536477;font-size:13px;line-height:1.55;overflow-wrap:anywhere">' + message + '</p>' +
          '<small style="color:#8a96a5;font-size:11px">' + escapeHTML(date) + '</small></div>' + readButton + '</article>';
    }).join("");
    list.querySelectorAll("[data-notification-read]").forEach(button => {
        button.addEventListener("click", () => markSellerNotificationRead(button.dataset.notificationRead));
    });
}

async function loadSellerNotifications() {
    if (!currentUser) return;
    const list = $("sellerNotificationsList");
    const { data, error } = await db.from("seller_notifications")
        .select("id,notification_type,title,message,related_order_id,is_read,created_at")
        .eq("seller_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(30);
    if (error) {
        console.error("Seller notifications error:", error);
        if (list) list.innerHTML = '<p style="margin:0;color:#b42318;font-size:13px">Notifications could not be loaded. Please refresh the dashboard.</p>';
        return;
    }
    sellerNotificationRows = data || [];
    renderSellerNotifications();
}

async function markSellerNotificationRead(notificationId) {
    const { error } = await db.from("seller_notifications")
        .update({ is_read: true })
        .eq("id", notificationId)
        .eq("seller_id", currentUser.id);
    if (error) {
        console.error("Notification read status error:", error);
        showMessage("Could not update this notification. Please try again.");
        return;
    }
    await loadSellerNotifications();
}
if ($("refreshSellerNotifications")) $("refreshSellerNotifications").addEventListener("click", loadSellerNotifications);

/* 17. LOAD ORDERS */

async function loadOrders() {
    if (!currentUser) return;

    const { data, error } = await db.from("orders")
        .select("*")
        .eq("seller_id", currentUser.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Orders loading error:", error);
        showMessage("Could not load orders: " + error.message);
        return;
    }

    orders = data || [];

    renderOrders();
    updateStatistics();
    renderAnalytics();
}


/* 18. ORDER TOTALS */

function getOrderTotal(order) {
    const hasTotal = order.total_amount !== null &&
        order.total_amount !== undefined &&
        order.total_amount !== "";

    const hasUnitPrice = order.unit_price !== null &&
        order.unit_price !== undefined &&
        order.unit_price !== "";

    if (hasTotal) {
        const total = Number(order.total_amount);
        if (Number.isFinite(total) && total >= 0) return total;
    }

    if (hasUnitPrice) {
        const unitPrice = Number(order.unit_price);
        const quantity = Number(order.quantity || 1);

        if (Number.isFinite(unitPrice) && unitPrice >= 0 &&
            Number.isFinite(quantity) && quantity > 0) {
            return unitPrice * quantity;
        }
    }

    return null;
}

function getOrderCurrency(order) {
    return String(order.currency || "").trim().toUpperCase();
}

function isRecordedOrder(order) {
    return getOrderTotal(order) !== null &&
        ["LRD", "USD"].includes(getOrderCurrency(order));
}

function isCompletedOrder(order) {
    return ["confirmed", "paid", "delivered"].includes(
        String(order.status || "").toLowerCase()
    );
}


/* 19. RENDER ORDERS */

function renderOrders() {
    if (!ordersTable) return;

    const search = $("orderSearch")?.value.toLowerCase().trim() || "";
    const filter = $("orderFilter")?.value || "all";

    const filtered = orders.filter(order => {
        const matchesSearch =
            String(order.customer_name || "").toLowerCase().includes(search) ||
            String(order.product_name || "").toLowerCase().includes(search) ||
            String(order.customer_phone || "").toLowerCase().includes(search);

        const status = String(order.status || "pending").toLowerCase();

        const matchesFilter =
            filter === "all" ||
            (filter === "pending" && status === "pending") ||
            (filter === "confirmed" && ["confirmed", "paid"].includes(status)) ||
            (filter === "delivered" && status === "delivered");

        return matchesSearch && matchesFilter;
    });

    const visible = filtered.slice(0, orderRowsVisible);
    renderDashboardPager(ordersTable, "orderTablePager", filtered.length, visible.length, () => {
        orderRowsVisible += DASHBOARD_PAGE_SIZE;
        renderOrders();
    });

    if (!filtered.length) {
        ordersTable.innerHTML = `<tr><td colspan="7">No orders found.</td></tr>`;
        return;
    }

    ordersTable.innerHTML = visible.map(order => {
        const quantity = Number(order.quantity || 1);
        const total = getOrderTotal(order);
        const currency = getOrderCurrency(order);
        const status = order.status || "Pending";
        const normalizedStatus = status.toLowerCase();

        let action = "";

        if (normalizedStatus === "pending") {
            action = `<button type="button" onclick="confirmSellerOrder('${order.id}')">Confirm</button>`;
        } else if (["confirmed", "paid"].includes(normalizedStatus)) {
            action = `<button type="button" onclick="markOrderDelivered('${order.id}')">Mark Delivered</button>`;
        }

        const totalDisplay = total === null
            ? "Historical price unavailable"
            : formatPrice(total, currency);

        return `
            <tr>
                <td>${escapeHTML(order.customer_name || "Customer")}</td>
                <td>${escapeHTML(order.customer_phone || "Not provided")}</td>
                <td>${escapeHTML(order.product_name || "Product")} ${escapeHTML(order.selected_size || "")}</td>
                <td>${quantity}</td>
                <td>${totalDisplay}</td>
                <td>${escapeHTML(status)}</td>
                <td>${action || "—"}</td>
            </tr>
        `;
    }).join("");
}

if ($("orderSearch")) $("orderSearch").addEventListener("input", () => { orderRowsVisible = DASHBOARD_PAGE_SIZE; renderOrders(); });
if ($("orderFilter")) $("orderFilter").addEventListener("change", () => { orderRowsVisible = DASHBOARD_PAGE_SIZE; renderOrders(); });


/* 20. CONFIRM ORDER */

window.confirmSellerOrder = async function(orderId) {
    if (!confirm("Confirm this order? Stock will be deducted.")) return;

    const { error } = await db.rpc("confirm_order_and_deduct_stock", {
        p_order_id: orderId
    });

    if (error) {
        console.error(error);
        showMessage("Order confirmation failed: " + error.message);
        return;
    }

    showMessage("Order confirmed successfully.");

    await Promise.all([loadOrders(), loadProducts()]);
};


/* 21. MARK ORDER DELIVERED */

window.markOrderDelivered = async function(orderId) {
    if (!confirm("Mark this order as delivered?")) return;

    const { error } = await db.from("orders")
        .update({ status: "Delivered" })
        .eq("id", orderId)
        .eq("seller_id", currentUser.id);

    if (error) {
        showMessage("Could not update order: " + error.message);
        return;
    }

    showMessage("Order marked as delivered.");
    await loadOrders();
};


/* 21A. SHOP VIEWS */

async function loadShopViews() {
    if (!currentUser) return;

    const element = $("shopViews");
    if (element) element.textContent = "Loading...";

    const { count, error } = await db.from("shop_views")
        .select("id", { count: "exact", head: true })
        .eq("seller_id", currentUser.id);

    if (error) {
        console.error("Shop views error:", error);
        if (element) element.textContent = "Unavailable";
        return;
    }

    totalShopViews = count || 0;

    if (element) element.textContent = totalShopViews.toLocaleString("en-US");
}


/* 22. DASHBOARD STATISTICS */

function updateStatistics() {
    if ($("totalProducts")) $("totalProducts").textContent = products.length;

    if ($("availableProducts")) {
        $("availableProducts").textContent =
            products.filter(product => product.available).length;
    }

    if ($("totalOrders")) $("totalOrders").textContent = orders.length;

    const pending = orders.filter(order =>
        String(order.status || "").toLowerCase() === "pending"
    ).length;

    if ($("pendingOrders")) $("pendingOrders").textContent = pending;
    if ($("activityPending")) $("activityPending").textContent = pending;

    if ($("shopViews")) {
        $("shopViews").textContent = totalShopViews.toLocaleString("en-US");
    }
}


/* 24. SALES CHART */

function renderSalesChart() {
    const canvas = $("salesChart");
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(rect.width, 280);
    const height = 240;
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const now = new Date();
    const days = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        days.push({
            date,
            label: date.toLocaleDateString("en-US", { weekday: "short" }),
            count: 0
        });
    }

    orders.filter(isCompletedOrder).forEach(order => {
        if (!order.created_at) return;

        const orderDate = new Date(order.created_at);
        orderDate.setHours(0, 0, 0, 0);

        const day = days.find(item => item.date.getTime() === orderDate.getTime());
        if (day) day.count += 1;
    });

    context.clearRect(0, 0, width, height);

    const padding = { top: 20, right: 18, bottom: 38, left: 30 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const maxValue = Math.max(4, ...days.map(day => day.count));
    const step = Math.ceil(maxValue / 4);

    context.font = "11px Arial";
    context.textAlign = "right";
    context.fillStyle = "#8491a2";
    context.strokeStyle = "#edf1f5";
    context.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
        const value = step * i;
        const y = padding.top + chartHeight - (value / (step * 4)) * chartHeight;

        context.beginPath();
        context.moveTo(padding.left, y);
        context.lineTo(width - padding.right, y);
        context.stroke();

        context.fillText(String(value), padding.left - 8, y + 4);
    }

    const points = days.map((day, index) => ({
        x: padding.left + (chartWidth / 6) * index,
        y: padding.top + chartHeight - (day.count / (step * 4)) * chartHeight,
        ...day
    }));

    context.beginPath();

    points.forEach((point, index) => {
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
    });

    context.strokeStyle = "#1764c0";
    context.lineWidth = 3;
    context.lineJoin = "round";
    context.stroke();

    points.forEach(point => {
        context.beginPath();
        context.arc(point.x, point.y, 4, 0, Math.PI * 2);
        context.fillStyle = "#1764c0";
        context.fill();

        context.font = "11px Arial";
        context.textAlign = "center";
        context.fillStyle = "#8491a2";
        context.fillText(point.label, point.x, height - 12);
    });
}


/* 25. BEST-SELLING PRODUCTS */

function renderBestSellers() {
    const container = $("bestSellersList");
    if (!container) return;

    const rankings = {};

    orders.filter(isCompletedOrder).forEach(order => {
        const name = order.product_name || "Product";
        const key = order.product_id || name;

        if (!rankings[key]) rankings[key] = { name, quantity: 0, orders: 0 };

        rankings[key].quantity += Number(order.quantity || 0);
        rankings[key].orders += 1;
    });

    const sorted = Object.values(rankings)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);

    if (!sorted.length) {
        container.innerHTML = `<p class="analytics-empty">No completed sales yet.</p>`;
        return;
    }

    container.innerHTML = sorted.map((item, index) => `
        <div class="analytics-row">
            <div class="analytics-row-main">
                <strong>${index + 1}. ${escapeHTML(item.name)}</strong>
                <small>${item.orders} completed order(s)</small>
            </div>
            <div class="analytics-row-value">${item.quantity} sold</div>
        </div>
    `).join("");
}


/* 26. RECENT CUSTOMER ORDERS */

function renderRecentOrders() {
    const container = $("recentOrdersList");
    if (!container) return;

    const recent = [...orders]
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        .slice(0, 5);

    if (!recent.length) {
        container.innerHTML = `<p class="analytics-empty">No customer orders yet.</p>`;
        return;
    }

    container.innerHTML = recent.map(order => {
        const amount = getOrderTotal(order);

        const amountText = amount === null
            ? "Historical price unavailable"
            : formatPrice(amount, getOrderCurrency(order));

        const date = order.created_at
            ? new Date(order.created_at).toLocaleDateString()
            : "Date unavailable";

        return `
            <div class="analytics-row">
                <div class="analytics-row-main">
                    <strong>${escapeHTML(order.product_name || "Product")}</strong>
                    <small>${escapeHTML(order.customer_name || "Customer")} · ${date}</small>
                </div>
                <div class="analytics-row-value">
                    ${amountText}
                    <small>${escapeHTML(order.status || "Pending")}</small>
                </div>
            </div>
        `;
    }).join("");
}


/* 27. BUSINESS ACTIVITY */

function renderActivitySummary() {
    const container = $("activitySummary");
    if (!container) return;

    const pending = orders.filter(order =>
        String(order.status || "").toLowerCase() === "pending"
    ).length;

    const completed = orders.filter(isCompletedOrder).length;

    const unavailable = products.filter(product =>
        !product.available || getProductStock(product) <= 0
    ).length;

    const totalUnits = products.reduce(
        (sum, product) => sum + getProductStock(product),
        0
    );

    container.innerHTML = `
        <div class="activity-item"><span>Total products listed</span><strong>${products.length}</strong></div>
        <div class="activity-item"><span>Units currently in stock</span><strong>${totalUnits}</strong></div>
        <div class="activity-item"><span>Completed orders</span><strong>${completed}</strong></div>
        <div class="activity-item"><span>Pending orders</span><strong>${pending}</strong></div>
        <div class="activity-item"><span>Unavailable / out of stock</span><strong>${unavailable}</strong></div>
    `;
}


/* 27A. RENDER ALL ANALYTICS - FIX FOR MISSING FUNCTION */

function renderLowStockAlerts() {
    const container = $("lowStockList");
    if (!container) return;

    const alerts = products
        .map(product => ({ product, stock: getProductStock(product) }))
        .filter(item => item.stock <= 5 || !item.product.available)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 8);

    if (!alerts.length) {
        container.innerHTML = `<p class="analytics-empty">All listed products have more than 5 units in stock. Great work!</p>`;
        return;
    }

    container.innerHTML = alerts.map(({ product, stock }) => {
        const outOfStock = stock <= 0 || !product.available;
        const status = outOfStock ? "Out of stock / unavailable" : "Low stock";
        return `
            <div class="analytics-row inventory-alert-row ${outOfStock ? "out-of-stock" : ""}">
                <div class="analytics-row-main">
                    <strong>${escapeHTML(product.name || "Product")}</strong>
                    <small>${status}</small>
                    <button type="button" class="inventory-edit-button"
                        onclick="editProduct('${String(product.id).replace(/'/g, "\\'")}')">
                        Update inventory
                    </button>
                </div>
                <div class="analytics-row-value">${stock} left</div>
            </div>
        `;
    }).join("");
}

/* 27A. RENDER ALL ANALYTICS */

function renderAnalytics() {
    renderSalesChart();
    renderBestSellers();
    renderRecentOrders();
    renderActivitySummary();
    renderLowStockAlerts();
}


/* 28. MOBILE NAVIGATION */

function openMobileMenu() {
    document.body.classList.add("sidebar-open");

    if ($("mobileOverlay")) $("mobileOverlay").classList.add("active");

    if ($("menuToggle")) {
        $("menuToggle").setAttribute("aria-expanded", "true");
        $("menuToggle").textContent = "✕";
        $("menuToggle").setAttribute("aria-label", "Close navigation");
    }
}

function closeMobileMenu() {
    document.body.classList.remove("sidebar-open");

    if ($("mobileOverlay")) $("mobileOverlay").classList.remove("active");

    if ($("menuToggle")) {
        $("menuToggle").setAttribute("aria-expanded", "false");
        $("menuToggle").textContent = "☰";
        $("menuToggle").setAttribute("aria-label", "Open navigation");
    }
}

if ($("menuToggle")) {
    $("menuToggle").addEventListener("click", () => {
        if (document.body.classList.contains("sidebar-open")) closeMobileMenu();
        else openMobileMenu();
    });
}

if ($("mobileOverlay")) $("mobileOverlay").addEventListener("click", closeMobileMenu);

document.querySelectorAll(".dashboard-nav-links a").forEach(link => {
    link.addEventListener("click", closeMobileMenu);
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMobileMenu();
});


/* 29. LOGOUT */

if ($("logoutBtn")) $("logoutBtn").addEventListener("click", logout);


/* 30. SUBSCRIPTION STATUS */

function formatSubscriptionDate(dateValue) {
    if (!dateValue) return "Not available";

    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "Not available";

    return date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getEffectiveSubscriptionStatus(subscription) {
    if (!subscription) return "unknown";

    const now = Date.now();

    const trialEnd = subscription.trial_ends_at
        ? new Date(subscription.trial_ends_at).getTime() : 0;

    const graceEnd = subscription.grace_period_ends_at
        ? new Date(subscription.grace_period_ends_at).getTime() : 0;

    const periodEnd = subscription.current_period_ends_at
        ? new Date(subscription.current_period_ends_at).getTime() : 0;

    if (subscription.status === "active" && periodEnd > now) return "active";
    if (subscription.status === "trialing" && trialEnd > now) return "trialing";

    if (graceEnd > now &&
        ["trialing", "grace_period", "pending_payment"].includes(subscription.status)) {
        return "grace_period";
    }

    return "expired";
}

async function loadSellerSubscription() {
    if (!currentUser) return;

    const { data, error } = await db.from("seller_subscriptions")
        .select("*")
        .eq("seller_id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Subscription loading error:", error);

        if ($("subscriptionPlanName")) $("subscriptionPlanName").textContent = "Unable to load subscription";
        if ($("subscriptionStatusText")) $("subscriptionStatusText").textContent = error.message;

        return;
    }

    sellerSubscription = data;

    if (!sellerSubscription) {
        if ($("subscriptionPlanName")) $("subscriptionPlanName").textContent = "Subscription not found";
        if ($("subscriptionStatusText")) $("subscriptionStatusText").textContent = "Please contact support.";
        return;
    }

    renderSellerSubscription();
    await loadLatestPaymentSubmission();
}

function renderSellerSubscription() {
    if (!sellerSubscription) return;

    const status = getEffectiveSubscriptionStatus(sellerSubscription);
    const plan = sellerSubscription.plan || "trial";

    const planName = {
        trial: "Free Trial",
        monthly: "Monthly Subscription",
        yearly: "Yearly Subscription"
    }[plan] || "Seller Subscription";

    if ($("subscriptionPlanName")) $("subscriptionPlanName").textContent = planName;

    const statusMessages = {
        trialing: "Your free trial is currently active.",
        grace_period: "Your subscription is in its grace period.",
        active: "Your paid subscription is active.",
        expired: "Your subscription has expired. Renew to restore your shop.",
        unknown: "Subscription status could not be determined."
    };

    if ($("subscriptionStatusText")) {
        $("subscriptionStatusText").textContent = statusMessages[status] || statusMessages.unknown;
    }

    if ($("subscriptionTrialEnd")) {
        $("subscriptionTrialEnd").textContent =
            formatSubscriptionDate(sellerSubscription.trial_ends_at);
    }

    if ($("subscriptionGraceEnd")) {
        $("subscriptionGraceEnd").textContent =
            formatSubscriptionDate(sellerSubscription.grace_period_ends_at);
    }

    startSubscriptionCountdown();
}


/* 31. SUBSCRIPTION COUNTDOWN */

function startSubscriptionCountdown() {
    if (subscriptionCountdownTimer) clearInterval(subscriptionCountdownTimer);

    function updateCountdown() {
        if (!$("subscriptionCountdown") || !sellerSubscription) return;

        const status = getEffectiveSubscriptionStatus(sellerSubscription);
        let targetDate = null;

        if (status === "trialing") targetDate = sellerSubscription.trial_ends_at;
        else if (status === "grace_period") targetDate = sellerSubscription.grace_period_ends_at;
        else if (status === "active") targetDate = sellerSubscription.current_period_ends_at;

        if (!targetDate) {
            $("subscriptionCountdown").textContent =
                status === "expired" ? "Expired" : "Not available";
            return;
        }

        const remaining = new Date(targetDate).getTime() - Date.now();

        if (remaining <= 0) {
            $("subscriptionCountdown").textContent = "Expired / updating";
            return;
        }

        const days = Math.floor(remaining / 86400000);
        const hours = Math.floor((remaining % 86400000) / 3600000);
        const minutes = Math.floor((remaining % 3600000) / 60000);

        $("subscriptionCountdown").textContent =
            `${days} days, ${hours} hours, ${minutes} minutes`;
    }

    updateCountdown();
    subscriptionCountdownTimer = setInterval(updateCountdown, 60000);
}


/* 32. PAYMENT SUBMISSION STATUS */

async function loadLatestPaymentSubmission() {
    if (!currentUser) return;

    const { data, error } = await db.from("subscription_payment_submissions")
        .select("*")
        .eq("seller_id", currentUser.id)
        .order("submitted_at", { ascending: false })
        .limit(1);

    if (error) {
        console.error("Payment status loading error:", error);
        return;
    }

    latestPaymentSubmission = data?.[0] || null;
    renderPaymentSubmissionStatus();
}

function renderPaymentSubmissionStatus() {
    const element = $("subscriptionPaymentStatus");
    if (!element) return;

    if (!latestPaymentSubmission) {
        element.textContent = "No payment submitted yet.";
        return;
    }

    const status = latestPaymentSubmission.status;

    if (status === "pending") {
        element.textContent = "Payment request started. Awaiting provider confirmation.";
    } else if (status === "approved") {
        element.textContent = "Payment confirmed.";
    } else if (status === "rejected") {
        element.textContent = "Payment was not completed. Please review the status before trying again.";
    } else {
        element.textContent = status || "Unknown";
    }

    if (latestPaymentSubmission.admin_note && status === "rejected") {
        element.textContent += " Note: " + latestPaymentSubmission.admin_note;
    }
}


/* 33. SUBSCRIPTION PAYMENT STATUS

   Payment initiation is handled only by subscription-checkout.html
   through the secure create-subscription-payment Edge Function.
   Do not collect transaction references or create manual payment rows
   from the seller dashboard.
*/

/* 34. WHATSAPP INVENTORY ALERT PREFERENCES */

async function loadWhatsAppAlertPreferences() {
    if (!currentUser) return;
    const { data, error } = await db.from("seller_notification_preferences")
        .select("whatsapp_inventory_alerts, whatsapp_phone")
        .eq("seller_id", currentUser.id).maybeSingle();
    if (error) { console.warn("WhatsApp preferences could not be loaded:", error.message); return; }
    if ($("whatsappAlertsEnabled")) $("whatsappAlertsEnabled").checked = data?.whatsapp_inventory_alerts === true;
    if ($("whatsappAlertPhone")) {
        let digits = String(data?.whatsapp_phone || "").replace(/[^0-9]/g, "");
        if (digits.startsWith("231")) digits = digits.slice(3);
        $("whatsappAlertPhone").value = digits.slice(-9);
    }
}

async function saveWhatsAppAlertPreferences(event) {
    event.preventDefault();
    if (!currentUser) return;
    const enabled = $("whatsappAlertsEnabled")?.checked === true;
    const digits = String($("whatsappAlertPhone")?.value || "").replace(/[^0-9]/g, "");
    const message = $("whatsappAlertsMessage");
    const button = $("saveWhatsappAlertsBtn");
    if (enabled && digits.length !== 9) { if (message) message.textContent = "Enter a valid 9-digit Liberia WhatsApp number before enabling alerts."; return; }
    if (button) { button.disabled = true; button.textContent = "Saving..."; }
    const { error } = await db.from("seller_notification_preferences").upsert({
        seller_id: currentUser.id,
        whatsapp_inventory_alerts: enabled,
        whatsapp_phone: enabled ? "+231" + digits : null,
        consented_at: enabled ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
    }, { onConflict: "seller_id" });
    if (button) { button.disabled = false; button.textContent = "Save WhatsApp Preferences"; }
    if (error) { console.error("WhatsApp preference save error:", error); if (message) message.textContent = "Could not save preferences. Please try again."; return; }
    if (message) message.textContent = enabled
        ? "Your consent and WhatsApp number have been saved. Automatic delivery will begin after maKlubo connects its WhatsApp messaging provider."
        : "WhatsApp inventory alerts are turned off.";
}

if ($("whatsappAlertsForm")) $("whatsappAlertsForm").addEventListener("submit", saveWhatsAppAlertPreferences);

/* 35. INITIALIZE DASHBOARD */

async function initializeDashboard() {
    const authenticated = await checkAuthentication();
    if (!authenticated) return;

    const profileLoaded = await loadSellerProfile();
    if (!profileLoaded) return;

    await loadAdminDashboardAccess();

    await Promise.all([
        loadProducts(),
        loadOrders(),
        loadSellerSubscription(),
        loadShopViews(),
        loadWhatsAppAlertPreferences(),
        loadSellerNotifications()
    ]);

    updateInventoryFields();
    updateCustomCategory();
}

document.addEventListener("DOMContentLoaded", initializeDashboard);


/* 36. RESPONSIVE ANALYTICS */

window.addEventListener("resize", () => {
    if (orders.length) renderAnalytics();
});