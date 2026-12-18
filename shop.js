const shopMetaVerifiedIcon = '<svg class="klubo-seal" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#0866ff" d="M22.00 12.00 L21.91 12.43 L21.66 12.85 L21.32 13.23 L20.96 13.58 L20.67 13.92 L20.50 14.28 L20.47 14.67 L20.55 15.11 L20.68 15.60 L20.79 16.10 L20.80 16.58 L20.66 17.00 L20.37 17.33 L19.95 17.56 L19.46 17.72 L18.97 17.85 L18.55 18.00 L18.22 18.22 L18.00 18.55 L17.85 18.97 L17.72 19.46 L17.56 19.95 L17.33 20.37 L17.00 20.66 L16.58 20.80 L16.10 20.79 L15.60 20.68 L15.11 20.55 L14.67 20.47 L14.28 20.50 L13.92 20.67 L13.58 20.96 L13.23 21.32 L12.85 21.66 L12.43 21.91 L12.00 22.00 L11.57 21.91 L11.15 21.66 L10.77 21.32 L10.42 20.96 L10.08 20.67 L9.72 20.50 L9.33 20.47 L8.89 20.55 L8.40 20.68 L7.90 20.79 L7.42 20.80 L7.00 20.66 L6.67 20.37 L6.44 19.95 L6.28 19.46 L6.15 18.97 L6.00 18.55 L5.78 18.22 L5.45 18.00 L5.03 17.85 L4.54 17.72 L4.05 17.56 L3.63 17.33 L3.34 17.00 L3.20 16.58 L3.21 16.10 L3.32 15.60 L3.45 15.11 L3.53 14.67 L3.50 14.28 L3.33 13.92 L3.04 13.58 L2.68 13.23 L2.34 12.85 L2.09 12.43 L2.00 12.00 L2.09 11.57 L2.34 11.15 L2.68 10.77 L3.04 10.42 L3.33 10.08 L3.50 9.72 L3.53 9.33 L3.45 8.89 L3.32 8.40 L3.21 7.90 L3.20 7.42 L3.34 7.00 L3.63 6.67 L4.05 6.44 L4.54 6.28 L5.03 6.15 L5.45 6.00 L5.78 5.78 L6.00 5.45 L6.15 5.03 L6.28 4.54 L6.44 4.05 L6.67 3.63 L7.00 3.34 L7.42 3.20 L7.90 3.21 L8.40 3.32 L8.89 3.45 L9.33 3.53 L9.72 3.50 L10.08 3.33 L10.42 3.04 L10.77 2.68 L11.15 2.34 L11.57 2.09 L12.00 2.00 L12.43 2.09 L12.85 2.34 L13.23 2.68 L13.58 3.04 L13.92 3.33 L14.28 3.50 L14.67 3.53 L15.11 3.45 L15.60 3.32 L16.10 3.21 L16.58 3.20 L17.00 3.34 L17.33 3.63 L17.56 4.05 L17.72 4.54 L17.85 5.03 L18.00 5.45 L18.22 5.78 L18.55 6.00 L18.97 6.15 L19.46 6.28 L19.95 6.44 L20.37 6.67 L20.66 7.00 L20.80 7.42 L20.79 7.90 L20.68 8.40 L20.55 8.89 L20.47 9.33 L20.50 9.72 L20.67 10.08 L20.96 10.42 L21.32 10.77 L21.66 11.15 L21.91 11.57 Z"/><path fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7.6 12.3l3 3 5.8-6"/></svg>';

/* =====================================================
   MAKLUBO.COM - SELLER SHOP
   Seller Information | Products | Search | Filtering
   Sorting | Inventory | Orders | WhatsApp | Shop Views
===================================================== */

// =====================================================
// 1. SUPABASE CONFIGURATION
// =====================================================

const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// =====================================================
// 2. HTML ELEMENTS
// =====================================================

const shopProducts = document.getElementById("shopProducts");
const orderPanel = document.getElementById("orderPanel");
const orderForm = document.getElementById("orderForm");
const orderMessage = document.getElementById("orderMessage");

const shopNameElement = document.getElementById("shopName");
const shopLocationElement = document.getElementById("shopLocation");
const shopDescriptionElement = document.getElementById("shopDescription");

const orderProductId = document.getElementById("orderProductId");
const selectedProductElement = document.getElementById("selectedProduct");
const sizeBox = document.getElementById("sizeBox");
const sizeSelect = document.getElementById("selectedSize");
const quantityInput = document.getElementById("orderQuantity");
const orderTotalElement = document.getElementById("orderTotal");
const submitButton = document.getElementById("submitOrder");

const customerNameInput = document.getElementById("customerName");
const customerPhoneInput = document.getElementById("customerPhone");

const shopSearch = document.getElementById("shopSearch");
const categoryFilter = document.getElementById("categoryFilter");
const sortProducts = document.getElementById("sortProducts");
const productCount = document.getElementById("productCount");


// =====================================================
// 3. GLOBAL VARIABLES
// =====================================================

let seller = null;
let sellerIsmaKluboVerified = false;
let products = [];
let selectedProduct = null;
let orderSubmitted = false;
let submittingOrder = false;

const params = new URLSearchParams(window.location.search);
const shopSlug = params.get("slug");


// =====================================================
// 4. HELPER FUNCTIONS
// =====================================================

function normalizeWhatsAppNumber(value) {
    let digits = String(value || "").replace(/\D/g, "");

    // Convert existing Liberian local numbers to international WhatsApp format.
    if (digits.startsWith("231")) {
        digits = digits.slice(3);
    } else if (digits.startsWith("0")) {
        digits = digits.slice(1);
    }

    return /^\d{9}$/.test(digits) ? "231" + digits : "";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}


function money(value, currency = "LRD") {
    const amount = Number(value);
    const code = String(currency || "LRD").toUpperCase();

    if (!Number.isFinite(amount)) {
        return code === "USD" ? "$0.00" : "L$0.00";
    }

    const formatted = amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    return code === "USD" ? "$" + formatted : "L$" + formatted;
}


function getProductCurrency(product) {
    const currency = String(product?.currency || "LRD").toUpperCase();

    return ["LRD", "USD"].includes(currency) ? currency : "LRD";
}


function getInventoryType(product) {
    return String(product?.inventory_type || "standard")
        .trim()
        .toLowerCase();
}


function getSizeStock(product) {
    let sizes = product?.size_stock || {};

    if (typeof sizes === "string") {
        try {
            sizes = JSON.parse(sizes);
        } catch (error) {
            console.warn("Invalid size_stock JSON:", error);
            sizes = {};
        }
    }

    if (!sizes || typeof sizes !== "object" || Array.isArray(sizes)) {
        return {};
    }

    return sizes;
}


function isSizedProduct(product) {
    return ["sneakers", "clothing"].includes(
        getInventoryType(product)
    );
}


// Returns null for legacy products whose inventory is not specified.
function stockFor(product) {
    if (!product) return 0;

    if (isSizedProduct(product)) {
        return Object.values(getSizeStock(product)).reduce(
            (sum, quantity) => {
                return sum + Math.max(0, Number(quantity) || 0);
            },
            0
        );
    }

    if (
        product.stock_quantity === null ||
        product.stock_quantity === undefined
    ) {
        return getInventoryType(product) === "standard" ? null : 0;
    }

    return Math.max(0, Number(product.stock_quantity) || 0);
}


function showMessage(message) {
    if (!shopProducts) return;

    shopProducts.innerHTML = "";

    const element = document.createElement("div");
    element.className = "empty-message";
    element.textContent = message;

    shopProducts.appendChild(element);
}


function setSubmitButtonState(disabled, text) {
    if (!submitButton) return;

    submitButton.disabled = disabled;
    submitButton.textContent = text;
}


function setOrderMessage(message) {
    if (orderMessage) {
        orderMessage.textContent = message;
    }
}


function getValidQuantity() {
    const quantity = Number(quantityInput?.value);

    if (!Number.isInteger(quantity) || quantity < 1) {
        return null;
    }

    return quantity;
}


function getOrderIdFromResponse(data) {
    const result = Array.isArray(data) ? data[0] : data;
    return result?.order_id || result?.id || "";
}


// =====================================================
// 5. SHOP VIEW TRACKING
// =====================================================

async function recordShopView() {
    if (!seller?.id) return;

    try {
        const { data: authData, error: authError } = await db.auth.getUser();

        if (authError) {
            console.warn("Could not verify visitor:", authError.message);
        }

        // A seller visiting their own shop must not increase their views.
        if (authData?.user?.id === seller.id) return;

        // Count one visit from this browser for each shop every 24 hours.
        // Unlike sessionStorage, localStorage survives page navigation,
        // refreshes, and closing/reopening the browser.
        const storageKey = "maklubo_shop_view_24h_" + seller.id;
        const now = Date.now();
        const twentyFourHours = 24 * 60 * 60 * 1000;
        let previousView = 0;

        try {
            previousView = Number(localStorage.getItem(storageKey) || 0);
        } catch (storageError) {
            console.warn("Persistent view tracking unavailable:", storageError);
            try {
                previousView = Number(sessionStorage.getItem(storageKey) || 0);
            } catch (_) {}
        }

        if (previousView && now - previousView < twentyFourHours) return;

        const { error } = await db.from("shop_views").insert({
            seller_id: seller.id
        });

        if (error) {
            console.error("SHOP VIEW ERROR:", error.message);
            return;
        }

        // Save the marker only after the database confirms the view.
        try {
            localStorage.setItem(storageKey, String(now));
        } catch (storageError) {
            try { sessionStorage.setItem(storageKey, String(now)); } catch (_) {}
        }

        console.log("Shop view recorded (one per browser per shop every 24 hours).");
    } catch (error) {
        console.error("SHOP VIEW TRACKING ERROR:", error);
    }
}


// =====================================================
// 6. PRODUCT SEARCH, CATEGORY AND SORTING
// =====================================================

function populateCategories() {
    if (!categoryFilter) return;

    const currentCategory = categoryFilter.value;

    const categories = [
        ...new Set(
            products
                .map(product => String(product.category || "").trim())
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b));

    categoryFilter.innerHTML = "";

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "All Categories";

    categoryFilter.appendChild(allOption);

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categoryFilter.appendChild(option);
    });

    if (categories.includes(currentCategory)) {
        categoryFilter.value = currentCategory;
    }
}


function getFilteredProducts() {
    const searchTerm = String(shopSearch?.value || "")
        .trim()
        .toLowerCase();

    const selectedCategory = String(categoryFilter?.value || "");
    const sortOption = String(sortProducts?.value || "newest");

    let filtered = products.filter(product => {
        const searchableText = [
            product.name,
            product.description,
            product.category,
            product.location
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch =
            !searchTerm || searchableText.includes(searchTerm);

        const matchesCategory =
            !selectedCategory ||
            String(product.category || "") === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    switch (sortOption) {
        case "name-asc":
            filtered.sort((a, b) =>
                String(a.name || "").localeCompare(String(b.name || ""))
            );
            break;

        case "price-asc":
            filtered.sort((a, b) =>
                Number(a.price) - Number(b.price)
            );
            break;

        case "price-desc":
            filtered.sort((a, b) =>
                Number(b.price) - Number(a.price)
            );
            break;

        case "newest":
        default:
            filtered.sort((a, b) =>
                new Date(b.created_at || 0) -
                new Date(a.created_at || 0)
            );
            break;
    }

    return filtered;
}


function updateProductCount(count) {
    if (!productCount) return;

    productCount.textContent =
        count + (count === 1 ? " product" : " products");
}


// =====================================================
// 7. LOAD SELLER SHOP
// =====================================================

async function loadShop() {
    try {
        if (!shopProducts) {
            throw new Error("Shop products container was not found.");
        }

        if (!shopSlug) {
            if (shopNameElement) {
                shopNameElement.textContent = "Shop link missing";
            }

            showMessage(
                "Shop link is missing. Please open this shop from the marketplace."
            );

            return;
        }

        if (shopNameElement) {
            shopNameElement.textContent = "Loading shop...";
        }

        showMessage("Connecting to maKlubo.com...");

        // Load seller information using the shop URL slug.
        const { data: sellerData, error: sellerError } = await db
            .from("sellers")
            .select(`
                id,
                name,
                phone,
                shop_name,
                shop_slug,
                location,
                bio,
                profile_photo_url
            `)
            .eq("shop_slug", shopSlug)
            .maybeSingle();

        if (sellerError) {
            console.error("SELLER ERROR:", sellerError);
            throw new Error(
                "Could not load seller: " + sellerError.message
            );
        }

        if (!sellerData) {
            if (shopNameElement) {
                shopNameElement.textContent = "Shop not found";
            }

            showMessage(
                "We could not find a seller with this shop link."
            );

            return;
        }

        seller = sellerData;

        // Check public verification. Use RPC first, then the public active-boost
        // policy as a fallback so visitors can still see the badge.
        let publicVerified = false;
        const { data: rpcVerified, error: rpcError } = await db
            .rpc("is_klubo_verified_seller", { p_seller_id: seller.id });
        if (!rpcError) {
            publicVerified = rpcVerified === true;
        } else {
            console.warn("Verification RPC unavailable; checking public active promotion:", rpcError.message);
            const now = new Date().toISOString();
            const { data: activeBoost, error: boostError } = await db
                .from("seller_visibility_boosts")
                .select("id")
                .eq("seller_id", seller.id)
                .eq("status", "active")
                .lte("starts_at", now)
                .gt("ends_at", now)
                .limit(1);
            publicVerified = !boostError && Boolean(activeBoost && activeBoost.length);
            if (boostError) console.warn("Public active promotion check failed:", boostError.message);
        }
        sellerIsmaKluboVerified = publicVerified;

        let verifiedBadge = document.getElementById("shopVerifiedBadge");
        if (!verifiedBadge && shopNameElement) {
            verifiedBadge = document.createElement("span");
            verifiedBadge.id = "shopVerifiedBadge";
            verifiedBadge.className = "shop-verified-badge";
            shopNameElement.insertAdjacentElement("afterend", verifiedBadge);
        }
        if (verifiedBadge) {
            verifiedBadge.innerHTML = shopMetaVerifiedIcon;
            verifiedBadge.title = "maKlubo Verified Seller";
            verifiedBadge.hidden = !sellerIsmaKluboVerified;
            verifiedBadge.style.display = sellerIsmaKluboVerified ? "inline-flex" : "none";
            verifiedBadge.setAttribute("aria-label", sellerIsmaKluboVerified ? "This seller is maKlubo Verified" : "");
            verifiedBadge.setAttribute("role", "status");
        }

        await recordShopView();

        // Display seller information.
        if (shopNameElement) {
            shopNameElement.textContent =
                seller.shop_name || seller.name || "Seller Shop";
        }

        if (shopLocationElement) {
            shopLocationElement.textContent =
                seller.location || "Liberia";
        }

        if (shopDescriptionElement) {
            shopDescriptionElement.textContent = seller.bio ||
                "Discover products from " + (seller.shop_name || seller.name || "this seller") + " on maKlubo.com.";
        }
        renderSellerProfile();

        // Load only products belonging to this seller.
        showMessage("Loading products...");

        const { data, error } = await db
            .from("products")
            .select(`
                id,
                seller_id,
                name,
                price,
                currency,
                photo_url,
                description,
                category,
                location,
                available,
                inventory_type,
                stock_quantity,
                size_stock,
                created_at
            `)
            .eq("seller_id", seller.id)
            .eq("available", true)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("PRODUCT ERROR:", error);
            throw new Error(
                "Could not load products: " + error.message
            );
        }

        // Keep in-stock products and legacy products with unknown stock.
        products = (data || []).filter(product => {
            const price = Number(product.price);
            const stock = stockFor(product);

            return (
                Number.isFinite(price) &&
                price >= 0 &&
                (stock === null || stock > 0)
            );
        });

        populateCategories();
        renderProducts();

        // Open the requested product order form when arriving from marketplace details.
        const requestedProductId = params.get("product");
        if (requestedProductId) {
            const requestedProduct = products.find(item => String(item.id) === requestedProductId);
            if (requestedProduct) openOrder(requestedProduct);
        }

    } catch (error) {
        console.error("SHOP ERROR:", error);

        if (shopNameElement) {
            shopNameElement.textContent = "Unable to load shop";
        }

        showMessage(
            error.message || "Something went wrong while loading this shop."
        );
    }
}


function renderSellerProfile() {
    const photo = document.getElementById("publicSellerPhoto");
    const name = document.getElementById("publicSellerName");
    const bio = document.getElementById("publicSellerBio");
    if (!seller) return;
    if (photo) {
        photo.src = seller.profile_photo_url || "https://placehold.co/112x112?text=Seller";
        photo.alt = (seller.name || seller.shop_name || "Seller") + " profile photo";
        photo.onerror = function(){ this.onerror=null; this.src="https://placehold.co/112x112?text=Seller"; };
    }
    if (name) name.textContent = seller.name || seller.shop_name || "Seller";
    if (bio) bio.textContent = seller.bio || "Discover products from this seller on maKlubo.com.";
}

// =====================================================
// 8. DISPLAY PRODUCTS
// =====================================================

function renderProducts() {
    if (!shopProducts) return;

    shopProducts.innerHTML = "";

    const filteredProducts = getFilteredProducts();

    updateProductCount(filteredProducts.length);

    if (!products.length) {
        const empty = document.createElement("div");
        empty.className = "empty-message";
        empty.textContent =
            "This seller currently has no products in stock.";

        shopProducts.appendChild(empty);
        return;
    }

    if (!filteredProducts.length) {
        const empty = document.createElement("div");
        empty.className = "empty-message";
        empty.textContent =
            "No products match your search. Try another search or category.";

        shopProducts.appendChild(empty);
        return;
    }

    filteredProducts.forEach(product => {
        const card = document.createElement("article");
        card.className = "product-card";

        const img = document.createElement("img");

        img.src = product.photo_url ||
            "https://placehold.co/400x300?text=maKlubo+Online";

        img.alt = product.name || "Product";
        img.loading = "lazy";

        img.onerror = function () {
            this.onerror = null;
            this.src = "https://placehold.co/400x300?text=No+Image";
        };

        const imageWrap = document.createElement("div");
        imageWrap.className = "shop-product-image-wrap";
        imageWrap.appendChild(img);

        if (sellerIsmaKluboVerified) {
            const verified = document.createElement("span");
            verified.className = "maklubo-verified-name-badge shop-product-verified";
            verified.innerHTML = '<span aria-hidden="true">✓</span>';
            verified.setAttribute("aria-label", "Product from a maKlubo Verified seller");
            verified.title = "maKlubo Verified";
            imageWrap.appendChild(verified);
        }

        const info = document.createElement("div");
        info.className = "product-info";

        const title = document.createElement("h3");
        title.textContent = product.name || "Unnamed Product";

        const price = document.createElement("p");
        price.className = "price";
        price.textContent = money(
            product.price,
            getProductCurrency(product)
        );

        const stock = document.createElement("p");
        stock.className = "stock";

        const quantity = stockFor(product);

        stock.textContent = quantity === null
            ? "Availability not specified"
            : quantity + " available";

        const description = document.createElement("p");
        description.className = "product-description";
        description.textContent = product.description || "";

        const category = document.createElement("p");
        category.className = "product-category";
        category.textContent = product.category || "General";

        const button = document.createElement("button");
        button.type = "button";
        button.className = "order-product-button";
        button.textContent = "Order Product";

        button.addEventListener("click", function () {
            openOrder(product);
        });

        info.append(
            title,
            price,
            stock,
            category,
            description,
            button
        );

        card.append(imageWrap, info);
        shopProducts.appendChild(card);
    });
}


// =====================================================
// 9. SEARCH / FILTER / SORT EVENTS
// =====================================================

if (shopSearch) {
    shopSearch.addEventListener("input", renderProducts);
}

if (categoryFilter) {
    categoryFilter.addEventListener("change", renderProducts);
}

if (sortProducts) {
    sortProducts.addEventListener("change", renderProducts);
}


// =====================================================
// 10. OPEN ORDER FORM
// =====================================================

function openOrder(product) {
    if (!product || !orderPanel || !orderForm) return;

    selectedProduct = product;
    orderSubmitted = false;
    submittingOrder = false;

    orderForm.reset();

    if (orderProductId) {
        orderProductId.value = product.id;
    }

    if (selectedProductElement) {
        selectedProductElement.textContent =
            product.name + " — " +
            money(product.price, getProductCurrency(product));
    }

    if (sizeSelect) {
        sizeSelect.innerHTML =
            '<option value="">Select a size</option>';
    }

    const sized = isSizedProduct(product);

    if (sized) {
        if (sizeBox) {
            sizeBox.style.display = "block";
        }

        if (sizeSelect) {
            sizeSelect.required = true;

            const sizeStock = getSizeStock(product);

            Object.entries(sizeStock).forEach(([size, quantity]) => {
                const available = Math.max(0, Number(quantity) || 0);

                if (available > 0) {
                    const option = document.createElement("option");

                    option.value = size;
                    option.textContent =
                        size + " (" + available + " available)";

                    sizeSelect.appendChild(option);
                }
            });
        }

        if (quantityInput) {
            // Start at one. The selected size will set the real maximum.
            quantityInput.min = 1;
            quantityInput.max = 1;
            quantityInput.value = 1;
        }

    } else {
        if (sizeBox) {
            sizeBox.style.display = "none";
        }

        if (sizeSelect) {
            sizeSelect.required = false;
            sizeSelect.value = "";
        }

        if (quantityInput) {
            const stock = stockFor(product);

            quantityInput.min = 1;
            quantityInput.max = stock === null ? 100 : Math.max(stock, 1);
            quantityInput.value = 1;
        }
    }

    setOrderMessage("");
    setSubmitButtonState(false, "Submit Order");

    orderPanel.classList.add("show");

    updateTotal();

    orderPanel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// =====================================================
// 11. GET SELECTED STOCK
// =====================================================

function selectedStock() {
    if (!selectedProduct) return 0;

    if (!isSizedProduct(selectedProduct)) {
        const stock = stockFor(selectedProduct);

        // Legacy products with unspecified stock are not capped in UI.
        return stock === null ? 100 : stock;
    }

    const size = sizeSelect?.value;

    if (!size) return 0;

    return Math.max(
        0,
        Number(getSizeStock(selectedProduct)[size]) || 0
    );
}


// =====================================================
// 12. UPDATE ORDER TOTAL
// =====================================================

function updateTotal() {
    if (!selectedProduct || !orderTotalElement) return;

    let quantity = Number(quantityInput?.value || 1);

    if (!Number.isFinite(quantity) || quantity < 1) {
        quantity = 1;
    }

    const price = Number(selectedProduct.price) || 0;
    const total = price * quantity;

    orderTotalElement.textContent =
        "Estimated total: " +
        money(total, getProductCurrency(selectedProduct));
}


// =====================================================
// 13. QUANTITY AND SIZE EVENTS
// =====================================================

if (quantityInput) {
    quantityInput.addEventListener("input", function () {
        if (selectedProduct) {
            const stock = selectedStock();

            if (Number(quantityInput.value) > stock) {
                quantityInput.value = Math.max(stock, 1);
            }
        }

        updateTotal();
    });
}


if (sizeSelect) {
    sizeSelect.addEventListener("change", function () {
        if (!selectedProduct || !quantityInput) return;

        const stock = selectedStock();

        quantityInput.max = Math.max(stock, 1);

        if (Number(quantityInput.value) > stock) {
            quantityInput.value = stock || 1;
        }

        updateTotal();
    });
}


// =====================================================
// 14. SUBMIT CUSTOMER ORDER
// =====================================================

if (orderForm) {
    orderForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (submittingOrder || orderSubmitted) {
            return;
        }

        if (!selectedProduct || !seller) {
            setOrderMessage(
                "Please select a product before placing your order."
            );
            return;
        }

        const name = customerNameInput?.value.trim() || "";
        const phone = customerPhoneInput?.value.trim() || "";
        const quantity = getValidQuantity();

        const size = isSizedProduct(selectedProduct)
            ? sizeSelect?.value
            : null;

        if (name.length < 2) {
            setOrderMessage("Please enter your full name.");
            return;
        }

        if (phone.replace(/\D/g, "").length < 5) {
            setOrderMessage("Please enter a valid phone number.");
            return;
        }

        if (quantity === null) {
            setOrderMessage("Enter a valid quantity.");
            return;
        }

        if (isSizedProduct(selectedProduct) && !size) {
            setOrderMessage("Please select a product size.");
            return;
        }

        const availableStock = selectedStock();

        if (availableStock < 1) {
            setOrderMessage(
                "This product or selected size is currently out of stock."
            );
            return;
        }

        if (quantity > availableStock) {
            setOrderMessage(
                "Sorry, the requested quantity is not available."
            );
            return;
        }

        submittingOrder = true;

        setSubmitButtonState(true, "Submitting...");
        setOrderMessage("Please wait while we submit your order...");

        // Open a tab directly from the customer's submit action. Browsers
        // often block WhatsApp tabs opened only after an asynchronous request.
        let whatsappWindow = null;
        if (seller.phone) {
            whatsappWindow = window.open("about:blank", "_blank");
        }

        try {
            const { data, error } = await db.rpc(
                "place_marketplace_order",
                {
                    p_product_id: selectedProduct.id,
                    p_customer_name: name,
                    p_customer_phone: phone,
                    p_quantity: quantity,
                    p_selected_size: size || null
                }
            );

            if (error) {
                console.error("ORDER ERROR:", error);
                throw new Error(error.message);
            }

            const result = Array.isArray(data) ? data[0] : data;

            if (!result?.success) {
                throw new Error(
                    result?.message || "The order could not be confirmed."
                );
            }

            const orderId = getOrderIdFromResponse(result);

            const orderCurrency = String(
                result.currency || getProductCurrency(selectedProduct)
            ).toUpperCase();

            const orderTotal = Number(
                result.total_amount ??
                (Number(selectedProduct.price) * quantity)
            );

            orderSubmitted = true;

            setOrderMessage(
                "Your order has been submitted successfully! The seller will review and confirm your order."
            );

            setSubmitButtonState(true, "Order Submitted");


            // Prepare the seller message. The customer chooses when to share it.
            if (seller.phone) {
                const sellerPhone = normalizeWhatsAppNumber(seller.phone);

                if (sellerPhone) {
                    const message =
                        "Hello " + (seller.shop_name || "Seller") +
                        ", I just submitted an order on maKlubo.com.\n\n" +
                        "Product: " + selectedProduct.name + "\n" +
                        "Unit Price: " +
                        money(result.unit_price ?? selectedProduct.price, orderCurrency) + "\n" +
                        "Quantity: " + quantity + "\n" +
                        "Estimated Total: " +
                        money(orderTotal, orderCurrency) + "\n" +
                        "Currency: " + orderCurrency + "\n" +
                        (size ? "Size: " + size + "\n" : "") +
                        "Customer: " + name + "\n" +
                        "Phone: " + phone + "\n" +
                        "Order ID: " + (orderId || "Submitted");

                    const shareButton = document.createElement("button");
                    shareButton.type = "button";
                    shareButton.className = "share-order-whatsapp-button";
                    shareButton.textContent = "Share Order with Seller";
                    shareButton.addEventListener("click", async function () {
                        shareButton.disabled = true;
                        shareButton.textContent = "Preparing order...";

                        try {
                            if (selectedProduct.photo_url && typeof File !== "undefined" &&
                                typeof navigator.share === "function") {
                                const imageResponse = await fetch(selectedProduct.photo_url);
                                if (!imageResponse.ok) {
                                    throw new Error("The product photo could not be downloaded.");
                                }

                                const imageBlob = await imageResponse.blob();
                                if (!imageBlob.type.startsWith("image/")) {
                                    throw new Error("The product link did not return an image.");
                                }

                                const extension = imageBlob.type.split("/")[1]?.split(";")[0] || "jpg";
                                const imageFile = new File(
                                    [imageBlob],
                                    "maKlubo-product." + extension,
                                    { type: imageBlob.type }
                                );
                                const shareData = { files: [imageFile], text: message };

                                if (typeof navigator.canShare === "function" &&
                                    navigator.canShare(shareData)) {
                                    shareButton.textContent = "Opening share options...";
                                    await navigator.share(shareData);
                                    shareButton.textContent = "Order Shared";
                                    return;
                                }
                            }

                            // Fallback: open the seller's WhatsApp chat with order details.
                            // WhatsApp click-to-chat cannot attach a photo automatically.
                            const fallbackURL = "https://wa.me/" + sellerPhone +
                                "?text=" + encodeURIComponent(message);
                            window.open(fallbackURL, "_blank", "noopener,noreferrer");
                            shareButton.textContent = "Open WhatsApp (text only)";
                            setOrderMessage("Your order is saved. This browser cannot share the photo directly, so WhatsApp will open with the order details only.");
                        } catch (shareError) {
                            if (shareError?.name === "AbortError") {
                                shareButton.textContent = "Share Order with Seller";
                                shareButton.disabled = false;
                                return;
                            }

                            console.error("ORDER PHOTO SHARE ERROR:", shareError);
                            const fallbackURL = "https://wa.me/" + sellerPhone +
                                "?text=" + encodeURIComponent(message);
                            window.open(fallbackURL, "_blank", "noopener,noreferrer");
                            shareButton.textContent = "Open WhatsApp (text only)";
                            setOrderMessage("Your order is saved, but the photo could not be shared. WhatsApp will open with the order details only.");
                        } finally {
                            if (shareButton.textContent !== "Order Shared") {
                                shareButton.disabled = false;
                            }
                        }
                    });

                    if (orderMessage) {
                        orderMessage.appendChild(document.createTextNode(" "));
                        orderMessage.appendChild(shareButton);
                    }
                } else {
                    setOrderMessage(
                        "Your order was submitted, but this seller's WhatsApp number is invalid. Please contact the seller through their shop."
                    );
                }
            } else {
                setOrderMessage("Your order was submitted successfully. The seller has not provided a WhatsApp number.");
            }

            // Reload shop inventory after successful order submission.
            await loadShop();

        } catch (error) {
            if (whatsappWindow && !whatsappWindow.closed) {
                whatsappWindow.close();
            }
            console.error("ORDER SUBMISSION ERROR:", error);

            setOrderMessage(
                "Order failed: " +
                (error.message || "Please try again.")
            );

            orderSubmitted = false;

            setSubmitButtonState(false, "Submit Order");

        } finally {
            submittingOrder = false;
        }
    });
}


// =====================================================
// 15. START SELLER SHOP
// =====================================================

loadShop();
