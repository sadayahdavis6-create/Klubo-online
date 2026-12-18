const metaVerifiedIcon = '<svg class="klubo-seal" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#0866ff" d="M22.00 12.00 L21.91 12.43 L21.66 12.85 L21.32 13.23 L20.96 13.58 L20.67 13.92 L20.50 14.28 L20.47 14.67 L20.55 15.11 L20.68 15.60 L20.79 16.10 L20.80 16.58 L20.66 17.00 L20.37 17.33 L19.95 17.56 L19.46 17.72 L18.97 17.85 L18.55 18.00 L18.22 18.22 L18.00 18.55 L17.85 18.97 L17.72 19.46 L17.56 19.95 L17.33 20.37 L17.00 20.66 L16.58 20.80 L16.10 20.79 L15.60 20.68 L15.11 20.55 L14.67 20.47 L14.28 20.50 L13.92 20.67 L13.58 20.96 L13.23 21.32 L12.85 21.66 L12.43 21.91 L12.00 22.00 L11.57 21.91 L11.15 21.66 L10.77 21.32 L10.42 20.96 L10.08 20.67 L9.72 20.50 L9.33 20.47 L8.89 20.55 L8.40 20.68 L7.90 20.79 L7.42 20.80 L7.00 20.66 L6.67 20.37 L6.44 19.95 L6.28 19.46 L6.15 18.97 L6.00 18.55 L5.78 18.22 L5.45 18.00 L5.03 17.85 L4.54 17.72 L4.05 17.56 L3.63 17.33 L3.34 17.00 L3.20 16.58 L3.21 16.10 L3.32 15.60 L3.45 15.11 L3.53 14.67 L3.50 14.28 L3.33 13.92 L3.04 13.58 L2.68 13.23 L2.34 12.85 L2.09 12.43 L2.00 12.00 L2.09 11.57 L2.34 11.15 L2.68 10.77 L3.04 10.42 L3.33 10.08 L3.50 9.72 L3.53 9.33 L3.45 8.89 L3.32 8.40 L3.21 7.90 L3.20 7.42 L3.34 7.00 L3.63 6.67 L4.05 6.44 L4.54 6.28 L5.03 6.15 L5.45 6.00 L5.78 5.78 L6.00 5.45 L6.15 5.03 L6.28 4.54 L6.44 4.05 L6.67 3.63 L7.00 3.34 L7.42 3.20 L7.90 3.21 L8.40 3.32 L8.89 3.45 L9.33 3.53 L9.72 3.50 L10.08 3.33 L10.42 3.04 L10.77 2.68 L11.15 2.34 L11.57 2.09 L12.00 2.00 L12.43 2.09 L12.85 2.34 L13.23 2.68 L13.58 3.04 L13.92 3.33 L14.28 3.50 L14.67 3.53 L15.11 3.45 L15.60 3.32 L16.10 3.21 L16.58 3.20 L17.00 3.34 L17.33 3.63 L17.56 4.05 L17.72 4.54 L17.85 5.03 L18.00 5.45 L18.22 5.78 L18.55 6.00 L18.97 6.15 L19.46 6.28 L19.95 6.44 L20.37 6.67 L20.66 7.00 L20.80 7.42 L20.79 7.90 L20.68 8.40 L20.55 8.89 L20.47 9.33 L20.50 9.72 L20.67 10.08 L20.96 10.42 L21.32 10.77 L21.66 11.15 L21.91 11.57 Z"/><path fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7.6 12.3l3 3 5.8-6"/></svg>';

// =====================================================
// MAKLUBO.COM - MARKETPLACE HOMEPAGE
// =====================================================

// 1. SUPABASE CONFIGURATION

const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// 2. HTML ELEMENTS

const productGrid = document.getElementById("productGrid");
const productCount = document.getElementById("productCount");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

let products = [];
let marketplaceShops = [];
let verifiedSellerIds = new Set();
let selectedCategory = "";
let selectedLocation = "";
let selectedSort = "recommended";
const MARKETPLACE_PAGE_SIZE = 16;
let nextProductOffset = 0;
let hasMoreProducts = true;
let isLoadingMoreProducts = false;


// 3. SELLER INFORMATION

function getSeller(product) {
    return product.sellers || {};
}


// 4. PRICE FORMATTING

function formatPrice(price, currency) {
    const amount = Number(price || 0);

    const selectedCurrency = String(currency || "LRD")
        .trim()
        .toUpperCase();

    const formattedAmount = amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    if (selectedCurrency === "USD" || selectedCurrency === "$") {
        return "$" + formattedAmount;
    }

    if (
        selectedCurrency === "LRD" ||
        selectedCurrency === "L$" ||
        selectedCurrency === ""
    ) {
        return "L$ " + formattedAmount;
    }

    return selectedCurrency + " " + formattedAmount;
}


// 5. STOCK INFORMATION

function getStockQuantity(product) {
    const inventoryType = String(
        product.inventory_type || ""
    ).toLowerCase();

    if (inventoryType === "standard") {
        return Number(product.stock_quantity || 0);
    }

    if (
        inventoryType === "sneakers" ||
        inventoryType === "clothing"
    ) {
        let sizes = product.size_stock || {};

        if (typeof sizes === "string") {
            try {
                sizes = JSON.parse(sizes);
            } catch {
                sizes = {};
            }
        }

        return Object.values(sizes).reduce(
            (total, quantity) => total + Number(quantity || 0),
            0
        );
    }

    return null;
}


function getStockStatus(product) {
    const stock = getStockQuantity(product);

    if (stock === null) {
        return {
            text: "Availability not specified",
            className: "stock-unknown"
        };
    }

    if (stock <= 0) {
        return {
            text: "Out of stock",
            className: "stock-out"
        };
    }

    if (stock <= 5) {
        return {
            text: "Only " + stock + " left",
            className: "stock-low"
        };
    }

    return {
        text: "In stock",
        className: "stock-available"
    };
}


// 6. LOAD PRODUCTS AND SELLER INFORMATION

async function loadProducts(append = false) {
    if (!productGrid || isLoadingMoreProducts) return;
    if (!append) {
        nextProductOffset = 0;
        hasMoreProducts = true;
        products = [];
        productGrid.innerHTML = `
            <div class="loading"><p>Loading products from maKlubo.com...</p></div>
        `;
        if (productCount) productCount.textContent = "Please wait...";
    }
    isLoadingMoreProducts = true;
    const loadButton = document.getElementById("loadMoreProductsButton");
    if (loadButton) { loadButton.disabled = true; loadButton.textContent = "Loading..."; }

    try {
        const from = nextProductOffset;
        const to = from + MARKETPLACE_PAGE_SIZE - 1;
        const { data: productData, error: productError } = await db
            .from("products")
            .select(`
                id, name, price, currency, photo_url, description, category,
                location, available, seller_id, inventory_type,
                stock_quantity, size_stock, created_at
            `)
            .eq("available", true)
            .order("created_at", { ascending: false })
            .range(from, to);

        if (productError) throw productError;
        const loadedProducts = productData || [];
        hasMoreProducts = loadedProducts.length === MARKETPLACE_PAGE_SIZE;
        nextProductOffset += loadedProducts.length;

        const sellerIds = [...new Set(loadedProducts.map(p => p.seller_id).filter(Boolean))];
        let sellerMap = {};
        if (sellerIds.length) {
            const { data: sellerData, error: sellerError } = await db
                .from("sellers")
                .select("id, name, shop_name, shop_slug, location")
                .in("id", sellerIds);
            if (sellerError) console.warn("Seller information could not be loaded:", sellerError);
            else (sellerData || []).forEach(seller => { sellerMap[seller.id] = seller; });
        }

        if (!append) {
            const { data: publicShops, error: publicShopError } = await db
                .from("sellers")
                .select("id, name, shop_name, shop_slug, location")
                .order("shop_name", { ascending: true });
            if (publicShopError) {
                console.warn("Shop directory could not be loaded:", publicShopError);
                marketplaceShops = Object.values(sellerMap);
            } else {
                // Fall back to sellers attached to visible products when the public
                // seller directory query returns no rows under current table policies.
                marketplaceShops = (publicShops && publicShops.length)
                    ? publicShops
                    : Object.values(sellerMap);
            }
        }

        // Render the shop directory immediately. Verification is supplementary;
        // a slow verification RPC must never leave the homepage stuck on "Discovering".
        try {
            renderMarketplaceShops();
        } catch (directoryError) {
            console.warn("Initial shop directory display error:", directoryError);
            const directory = document.getElementById("marketplaceShopDirectory");
            const count = document.getElementById("shopDirectoryCount");
            if (count) count.textContent = "Shop directory";
            if (directory) directory.textContent = "Local shop listings are temporarily unavailable. Please check back soon.";
        }

        // Public visitors cannot read seller_visibility_boosts directly.
        // Ask the security-definer RPC for each seller's public verified status.
        const publicSellerIds = [...new Set([
            ...Object.keys(sellerMap),
            ...marketplaceShops.map(shop => shop.id),
            ...loadedProducts.map(product => product.seller_id)
        ].filter(Boolean))];

        const verificationResults = await Promise.all(publicSellerIds.map(async sellerId => {
            const { data, error } = await db.rpc(
                "is_klubo_verified_seller",
                { p_seller_id: sellerId }
            );
            if (error) {
                console.warn("Could not check maKlubo verification for seller:", sellerId, error.message);
                return [sellerId, false];
            }
            return [sellerId, data === true];
        }));

        verifiedSellerIds = new Set(
            verificationResults.filter(([, isVerified]) => isVerified).map(([sellerId]) => sellerId)
        );
        const boostedSellerIds = verifiedSellerIds;

        marketplaceShops = marketplaceShops.map(shop => ({
            ...shop,
            maklubo_verified: verifiedSellerIds.has(shop.id)
        }));

        // Never leave the loading placeholder visible if directory rendering fails.
        try {
            renderMarketplaceShops();
        } catch (directoryError) {
            console.warn("Shop directory display error:", directoryError);
            const directory = document.getElementById("marketplaceShopDirectory");
            const count = document.getElementById("shopDirectoryCount");
            if (count) count.textContent = "Shop directory";
            if (directory) directory.textContent = "Local shop listings are temporarily unavailable. Please check back soon.";
        }

        // Apply the verified status to every product from that seller.

        const pageProducts = loadedProducts.map(product => ({
            ...product,
            sellers: { ...(sellerMap[product.seller_id] || {}), maklubo_verified: boostedSellerIds.has(product.seller_id) },
            maklubo_verified: boostedSellerIds.has(product.seller_id)
        })).filter(product => {
            const stock = getStockQuantity(product);
            return stock === null || stock > 0;
        });

        products = append ? products.concat(pageProducts) : pageProducts;
        products.sort((left, right) => Number(right.maklubo_verified) - Number(left.maklubo_verified));
        searchProducts();
        console.log("maKlubo marketplace loaded:", products.length, "products.");
    } catch (error) {
        console.error("Product loading error:", error);
        if (!append) {
            productGrid.innerHTML = `
                <div class="empty-message">
                    <h3>Unable to load products</h3>
                    <p>${escapeHTML(error.message || "Please try again.")}</p>
                    <button id="retryProductsButton" type="button">Try Again</button>
                </div>`;
            if (productCount) productCount.textContent = "Products unavailable";
            document.getElementById("retryProductsButton")?.addEventListener("click", () => loadProducts(false));
        } else if (productCount) {
            productCount.textContent = "Could not load more products. Please try again.";
        }
    } finally {
        isLoadingMoreProducts = false;
        const button = document.getElementById("loadMoreProductsButton");
        if (button) { button.disabled = false; button.textContent = "Load More Products"; }
    }
}

// 7. SAFE TEXT DISPLAY

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 8. CREATE PRODUCT CARD

function createProductCard(product) {
    const seller = getSeller(product);

    const card = document.createElement("article");
    card.className = "product-card";

    // Product image
    const imageWrapper = document.createElement("div");
    imageWrapper.className = "product-image-wrap";

    const image = document.createElement("img");
    image.src = product.photo_url ||
        "https://placehold.co/500x500?text=maKlubo+Online";

    image.alt = product.name || "Marketplace product";
    image.loading = "lazy";

    image.onerror = function () {
        this.onerror = null;
        this.src = "https://placehold.co/500x500?text=maKlubo+Online";
    };

    imageWrapper.appendChild(image);
    if (product.maklubo_verified) {
        const verified = document.createElement("span");
        verified.className = "maklubo-verified-badge";
        verified.innerHTML = metaVerifiedIcon;
        verified.setAttribute("aria-label", "maKlubo Verified seller");
        verified.title = "maKlubo Verified";
        verified.style.cssText = "position:absolute;top:10px;right:10px;z-index:2";
        imageWrapper.style.position = "relative";
        imageWrapper.appendChild(verified);
    }

    // Product information
    const info = document.createElement("div");
    info.className = "product-info";

    const category = document.createElement("span");
    category.className = "product-category";
    category.textContent = product.category || "General";

    const name = document.createElement("h3");
    name.textContent = product.name || "Unnamed product";

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatPrice(product.price, product.currency);

    const stock = document.createElement("span");
    const stockStatus = getStockStatus(product);

    stock.className = "product-stock " + stockStatus.className;
    stock.textContent = stockStatus.text;

    const location = document.createElement("p");
    location.className = "product-location";
    location.textContent =
        product.location || seller.location || "Liberia";

    const sellerLine = document.createElement("div");
    sellerLine.className = "product-seller-line";

    const sellerName = document.createElement("p");
    sellerName.className = "product-seller";
    sellerName.textContent =
        seller.shop_name || seller.name || "Local Seller";

    if (product.maklubo_verified) {
        const sellerBadge = document.createElement("span");
        sellerBadge.className = "maklubo-verified-name-badge";
        sellerBadge.innerHTML = metaVerifiedIcon;
        sellerBadge.setAttribute("aria-label", "maKlubo Verified seller");
        sellerBadge.title = "maKlubo Verified";
        sellerBadge.style.marginLeft = "auto";
        sellerLine.append(sellerName, sellerBadge);
    } else {
        sellerLine.appendChild(sellerName);
    }

    info.append(
        category,
        name,
        price,
        stock,
        location,
        sellerLine
    );

    // Seller identity stays clear and clickable.
    // Visit shop
    const actions = document.createElement("div");
    actions.className = "product-actions";

    const shopButton = document.createElement("button");
    shopButton.type = "button";
    shopButton.className = "visit-shop-button";
    shopButton.textContent = "Visit Shop →";

    shopButton.addEventListener("click", () => {
        if (seller.shop_slug) {
            window.location.href =
                "shop.html?slug=" +
                encodeURIComponent(seller.shop_slug) +
                "#shopProducts";
        } else {
            alert(
                "This seller's shop page is not available yet."
            );
        }
    });

    const detailsButton = document.createElement("button");
    detailsButton.type = "button";
    detailsButton.className = "product-details-button";
    detailsButton.textContent = "View Details";
    detailsButton.addEventListener("click", () => showProductDetails(product));
    imageWrapper.tabIndex = 0;
    imageWrapper.setAttribute("role", "button");
    imageWrapper.setAttribute("aria-label", "View details for " + (product.name || "product"));
    imageWrapper.addEventListener("click", () => showProductDetails(product));
    imageWrapper.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); showProductDetails(product); }
    });
    name.classList.add("product-card-title-link");
    name.addEventListener("click", () => showProductDetails(product));
    actions.append(detailsButton, shopButton);
    card.append(imageWrapper, info, actions);

    return card;
}

// Product details popup.
function showProductDetails(product) {
    const seller = getSeller(product);
    let modal = document.getElementById("makluboProductDetailsModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "makluboProductDetailsModal";
        modal.className = "product-details-modal";
        modal.innerHTML = '<div class="product-details-dialog" role="dialog" aria-modal="true" aria-labelledby="productDetailsTitle"><button type="button" class="product-details-close" aria-label="Close">×</button><div class="product-details-content"></div></div>';
        document.body.appendChild(modal);
        modal.addEventListener("click", event => { if (event.target === modal || event.target.closest(".product-details-close")) closeProductDetails(); });
        document.addEventListener("keydown", event => { if (event.key === "Escape") closeProductDetails(); });
    }
    const content = modal.querySelector(".product-details-content");
    const stock = getStockQuantity(product);
    const stockText = stock === null ? "Availability not specified" : stock <= 0 ? "Out of stock" : stock + " available";
    const verifiedSellerBadge = seller.maklubo_verified
      ? '<span class="maklubo-detail-verified"><span class="klubo-seal-wrap">' + metaVerifiedIcon + '</span> maKlubo Verified Seller</span>'
      : "";
    let sizes = product.size_stock || {};
    if (typeof sizes === "string") { try { sizes = JSON.parse(sizes); } catch (_) { sizes = {}; } }
    const sizeText = sizes && typeof sizes === "object" ? Object.entries(sizes).filter(([,q]) => Number(q) > 0).map(([s,q]) => s + " (" + q + ")").join(", ") : "";
    content.innerHTML = '<div class="product-details-image"><img src="' + escapeHTML(product.photo_url || "https://placehold.co/700x700?text=maKlubo+Online") + '" alt="' + escapeHTML(product.name || "Product") + '" onerror="this.src=\'https://placehold.co/700x700?text=maKlubo+Online\'"></div>' +
      '<div class="product-details-copy">' + verifiedSellerBadge + '<span class="product-category">' + escapeHTML(product.category || "General") + '</span><h2 id="productDetailsTitle">' + escapeHTML(product.name || "Unnamed product") + '</h2><p class="product-details-price">' + escapeHTML(formatPrice(product.price, product.currency)) + '</p><p class="product-details-stock">' + escapeHTML(stockText) + '</p><p class="product-details-description">' + escapeHTML(product.description || "The seller has not added a product description yet.") + '</p>' +
      (sizeText ? '<p><strong>Available sizes:</strong> ' + escapeHTML(sizeText) + '</p>' : "") +
      '<p><strong>Shop:</strong> ' + escapeHTML(seller.shop_name || seller.name || "Local Seller") + '</p><p><strong>Location:</strong> ' + escapeHTML(product.location || seller.location || "Liberia") + '</p><div class="product-details-actions"><button type="button" class="product-order-now" ' + (stock !== null && stock <= 0 ? "disabled" : "") + '>Order Now</button><button type="button" class="product-visit-shop">Visit Shop</button></div></div>';
    modal.classList.add("open");
    document.body.classList.add("product-modal-open");
    modal.querySelector(".product-order-now").addEventListener("click", () => {
        if (!seller.shop_slug) { alert("This seller shop page is not available yet."); return; }
        window.location.href = "shop.html?slug=" + encodeURIComponent(seller.shop_slug) + "&product=" + encodeURIComponent(product.id) + "#shopProducts";
    });
    modal.querySelector(".product-visit-shop").addEventListener("click", () => {
        if (!seller.shop_slug) { alert("This seller shop page is not available yet."); return; }
        window.location.href = "shop.html?slug=" + encodeURIComponent(seller.shop_slug) + "#shopProducts";
    });
}

function closeProductDetails() {
    const modal = document.getElementById("makluboProductDetailsModal");
    if (modal) modal.classList.remove("open");
    document.body.classList.remove("product-modal-open");
}


// 9. DISPLAY PRODUCTS

function createShopResultCard(seller) {
    const card = document.createElement("article");
    card.className = "product-card shop-result-card";

    const visual = document.createElement("div");
    visual.className = "shop-result-visual";
    visual.textContent = "SHOP";

    const info = document.createElement("div");
    info.className = "product-info";

    const label = document.createElement("span");
    label.className = "product-category";
    label.textContent = "LOCAL BUSINESS";

    const name = document.createElement("h3");
    name.textContent = seller.shop_name || seller.name || "Local Shop";

    const shopIdentity = document.createElement("div");
    shopIdentity.className = "shop-result-identity";
    shopIdentity.appendChild(name);
    if (seller.maklubo_verified) {
        const badge = document.createElement("span");
        badge.className = "maklubo-verified-name-badge";
        badge.innerHTML = metaVerifiedIcon;
        badge.setAttribute("aria-label", "maKlubo Verified seller");
        badge.title = "maKlubo Verified";
        shopIdentity.appendChild(badge);
    }

    const location = document.createElement("p");
    location.className = "product-location";
    location.textContent = seller.location || "Liberia";

    const action = document.createElement("div");
    action.className = "product-actions";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "visit-shop-button";
    button.textContent = "Visit Shop";
    button.addEventListener("click", () => {
        if (!seller.shop_slug) {
            alert("This shop page is not available yet.");
            return;
        }
        window.location.href = "shop.html?slug=" +
            encodeURIComponent(seller.shop_slug) + "#shopProducts";
    });

    info.append(label, shopIdentity, location);
    action.appendChild(button);
    card.append(visual, info, action);
    return card;
}



function renderMarketplaceShops() {
    const directory = document.getElementById("marketplaceShopDirectory");
    const count = document.getElementById("shopDirectoryCount");
    if (!directory) return;

    const shops = [...marketplaceShops]
        .filter(shop => shop.shop_slug)
        .sort((a, b) =>
            Number(Boolean(b.maklubo_verified)) - Number(Boolean(a.maklubo_verified)) ||
            String(a.shop_name || a.name || "").localeCompare(String(b.shop_name || b.name || ""))
        );

    if (count) count.textContent = shops.length + (shops.length === 1 ? " shop" : " shops");
    directory.replaceChildren();

    if (!shops.length) {
        const empty = document.createElement("p");
        empty.className = "shop-directory-empty";
        empty.textContent = "Local shops will appear here as sellers create their storefronts.";
        directory.appendChild(empty);
        return;
    }

    shops.slice(0, 8).forEach(shop => {
        const card = document.createElement("article");
        card.className = "shop-directory-card";

        const icon = document.createElement("span");
        icon.className = "shop-directory-icon";
        icon.textContent = "🏪";

        const details = document.createElement("div");
        details.className = "shop-directory-details";

        const nameRow = document.createElement("div");
        nameRow.className = "shop-directory-name-row";

        const name = document.createElement("h3");
        name.textContent = shop.shop_name || shop.name || "Local Shop";
        nameRow.appendChild(name);

        if (shop.maklubo_verified) {
            const badge = document.createElement("span");
            badge.className = "shop-directory-verified";
            badge.innerHTML = metaVerifiedIcon;
            badge.title = "maKlubo Verified Seller";
            badge.setAttribute("aria-label", "maKlubo Verified Seller");
            nameRow.appendChild(badge);
        }

        const location = document.createElement("p");
        location.textContent = shop.location || "Liberia";

        const link = document.createElement("a");
        link.className = "shop-directory-link";
        link.href = "shop.html?slug=" + encodeURIComponent(shop.shop_slug);
        link.textContent = "Visit Shop →";

        details.append(nameRow, location, link);
        card.append(icon, details);
        directory.appendChild(card);
    });
}

// 9. DISPLAY PRODUCTS AND SHOP MATCHES

function displayProducts(items, shopMatches = []) {
    // Keep the marketplace focused on products only. Seller/shop matches
    // must not be inserted above product cards.
    productGrid.innerHTML = "";

    if (productCount) {
        const productLabel = items.length === 1 ? "product" : "products";
        productCount.textContent = items.length + " " + productLabel;
    }

    items.forEach(product => productGrid.appendChild(createProductCard(product)));

    if (hasMoreProducts) {
        const loadMoreWrap = document.createElement("div");
        loadMoreWrap.className = "marketplace-load-more";
        const loadMore = document.createElement("button");
        loadMore.id = "loadMoreProductsButton";
        loadMore.type = "button";
        loadMore.textContent = "Load More Products";
        loadMore.addEventListener("click", () => loadProducts(true));
        loadMoreWrap.appendChild(loadMore);
        productGrid.appendChild(loadMoreWrap);
    }

    if (!items.length) {
        const empty = document.createElement("div");
        empty.className = "empty-message";
        const heading = document.createElement("h3");
        heading.textContent = "No products found";
        const message = document.createElement("p");
        message.textContent = "Try another product name or adjust your filters.";
        empty.append(heading, message);
        productGrid.appendChild(empty);
    }
}


// 10. SEARCH AND CATEGORY FILTERING

function searchProducts() {
    const query = (searchInput?.value || "").toLowerCase().trim();

    const filtered = products.filter(product => {
        const seller = getSeller(product);
        const searchableText = [
            product.name, product.category, product.location,
            product.description, seller.shop_name, seller.name, seller.location
        ].filter(Boolean).join(" ").toLowerCase();

        const matchesSearch = !query || searchableText.includes(query);
        const matchesCategory =
            !selectedCategory ||
            String(product.category || "").toLowerCase() === selectedCategory.toLowerCase();
        const productLocation = String(product.location || "").trim().toLowerCase();
        const sellerLocation = String(seller.location || "").trim().toLowerCase();
        const matchesLocation = !selectedLocation || productLocation.includes(selectedLocation) || sellerLocation.includes(selectedLocation);
        return matchesSearch && matchesCategory && matchesLocation;
    });

    const matchingShops = query
        ? marketplaceShops.filter(seller => [
            seller.shop_name, seller.name, seller.location
        ].filter(Boolean).join(" ").toLowerCase().includes(query))
            .sort((a, b) =>
                Number(Boolean(b.maklubo_verified)) - Number(Boolean(a.maklubo_verified)) ||
                String(a.shop_name || a.name || "").localeCompare(String(b.shop_name || b.name || ""))
            )
        : [];

    if (selectedSort === "newest") {
        filtered.sort((a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } else if (selectedSort === "price-low") {
        filtered.sort((a,b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (selectedSort === "price-high") {
        filtered.sort((a,b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (selectedSort === "name") {
        filtered.sort((a,b) => String(a.name || "").localeCompare(String(b.name || "")));
    } else {
        filtered.sort((a,b) => Number(Boolean(b.maklubo_verified)) - Number(Boolean(a.maklubo_verified)) || new Date(b.created_at || 0) - new Date(a.created_at || 0));
    }

    displayProducts(filtered, matchingShops);
}


// 11. SEARCH EVENT LISTENERS

let marketplaceSearchTimer = null;
let marketplaceSearchRequest = 0;

async function searchEntireMarketplace() {
    const query = (searchInput?.value || "").trim();
    const requestId = ++marketplaceSearchRequest;

    if (!query) {
        loadProducts(false);
        return;
    }

    // Keep searches safe for PostgREST filter syntax.
    const safeQuery = query.replace(/[,%()]/g, " ").replace(/\\s+/g, " ").trim();
    if (!safeQuery) {
        searchProducts();
        return;
    }

    if (productGrid) productGrid.innerHTML = '<div class="loading"><p>Searching all maKlubo products...</p></div>';
    if (productCount) productCount.textContent = "Searching all products...";

    try {
        const pattern = "%" + safeQuery + "%";
        const [productResult, sellerResult] = await Promise.all([
            db.from("products")
                .select("id, name, price, currency, photo_url, description, category, location, available, seller_id, inventory_type, stock_quantity, size_stock, created_at")
                .eq("available", true)
                .or("name.ilike." + pattern + ",category.ilike." + pattern + ",location.ilike." + pattern + ",description.ilike." + pattern)
                .order("created_at", { ascending: false })
                .limit(200),
            db.from("sellers")
                .select("id, name, shop_name, shop_slug, location")
                .or("name.ilike." + pattern + ",shop_name.ilike." + pattern + ",location.ilike." + pattern)
                .limit(100)
        ]);

        if (requestId !== marketplaceSearchRequest) return;
        if (productResult.error) throw productResult.error;
        if (sellerResult.error) console.warn("Seller search returned an error:", sellerResult.error);

        const sellers = sellerResult.data || [];
        const sellerIds = [...new Set(sellers.map(seller => seller.id).filter(Boolean))];
        let sellerProducts = [];
        if (sellerIds.length) {
            const result = await db.from("products")
                .select("id, name, price, currency, photo_url, description, category, location, available, seller_id, inventory_type, stock_quantity, size_stock, created_at")
                .eq("available", true)
                .in("seller_id", sellerIds)
                .order("created_at", { ascending: false })
                .limit(200);
            if (result.error) console.warn("Products from matching shops could not be loaded:", result.error);
            else sellerProducts = result.data || [];
        }

        if (requestId !== marketplaceSearchRequest) return;

        const allMatches = [...(productResult.data || []), ...sellerProducts];
        const uniqueProducts = [...new Map(allMatches.map(product => [product.id, product])).values()];
        const allSellerIds = [...new Set(uniqueProducts.map(product => product.seller_id).filter(Boolean))];
        const sellerMap = Object.fromEntries(sellers.map(seller => [seller.id, seller]));

        const missingSellerIds = allSellerIds.filter(id => !sellerMap[id]);
        if (missingSellerIds.length) {
            const result = await db.from("sellers")
                .select("id, name, shop_name, shop_slug, location")
                .in("id", missingSellerIds);
            if (!result.error) (result.data || []).forEach(seller => { sellerMap[seller.id] = seller; });
        }

        const verification = await Promise.all(allSellerIds.map(async sellerId => {
            const { data, error } = await db.rpc("is_klubo_verified_seller", { p_seller_id: sellerId });
            return [sellerId, !error && data === true];
        }));
        if (requestId !== marketplaceSearchRequest) return;

        const verified = new Set(verification.filter(([, value]) => value).map(([id]) => id));
        const matches = uniqueProducts.map(product => ({
            ...product,
            sellers: { ...(sellerMap[product.seller_id] || {}), maklubo_verified: verified.has(product.seller_id) },
            maklubo_verified: verified.has(product.seller_id)
        })).filter(product => {
            const stock = getStockQuantity(product);
            return stock === null || stock > 0;
        });

        const matchingShops = sellers.map(seller => ({
            ...seller,
            maklubo_verified: verified.has(seller.id)
        }));
        products = matches;
        marketplaceShops = matchingShops;
        hasMoreProducts = false;
        searchProducts();
    } catch (error) {
        console.error("Full marketplace search failed:", error);
        if (requestId !== marketplaceSearchRequest) return;
        if (productCount) productCount.textContent = "Search unavailable";
        if (productGrid) productGrid.innerHTML = '<div class="empty-message"><h3>Search could not be completed</h3><p>Please try again in a moment.</p></div>';
    }
}

if (searchInput) {
    searchInput.addEventListener("input", () => {
        clearTimeout(marketplaceSearchTimer);
        const query = searchInput.value.trim();
        if (!query) {
            marketplaceSearchRequest++;
            loadProducts(false);
            return;
        }
        marketplaceSearchTimer = setTimeout(searchEntireMarketplace, 300);
    });
}

if (searchButton) {
    searchButton.addEventListener("click", searchEntireMarketplace);
}


// 12. CATEGORY EVENT LISTENERS

document.querySelectorAll(".category").forEach(button => {
    button.addEventListener("click", () => {
        const category = button.dataset.category || "";

        selectedCategory =
            selectedCategory === category ? "" : category;

        document.querySelectorAll(".category").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.category === selectedCategory &&
                selectedCategory !== ""
            );
        });

        searchProducts();

        document
            .getElementById("marketplace")
            ?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
    });
});


// 13. MARKETPLACE FILTER CONTROLS
const categoryFilter = document.getElementById("categoryFilter");
const locationSearch = document.getElementById("locationSearch");
const sortProducts = document.getElementById("sortProducts");
const clearFiltersButton = document.getElementById("clearMarketplaceFilters");

function updateCategoryOptions() {
    if (!categoryFilter) return;
    const current = selectedCategory;
    const categories = [...new Set(products.map(product => String(product.category || "").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    categoryFilter.innerHTML = '<option value="">All categories</option>';
    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category.toLowerCase();
        option.textContent = category;
        categoryFilter.appendChild(option);
    });
    categoryFilter.value = categories.some(category => category.toLowerCase() === current) ? current : "";
    selectedCategory = categoryFilter.value;
}

function updateLocationOptions() {
    const suggestions = document.getElementById("locationSuggestions");
    if (!suggestions) return;
    const locations = [...new Set([
        "Water Side",
        "Red Light",
        ...marketplaceShops.map(seller => seller.location),
        ...products.flatMap(product => {
            const seller = getSeller(product);
            return [product.location, seller.location];
        })
    ].map(value => String(value || "").trim()).filter(Boolean))].sort((a,b) => a.localeCompare(b));
    suggestions.innerHTML = "";
    locations.forEach(location => {
        const option = document.createElement("option");
        option.value = location;
        suggestions.appendChild(option);
    });
}

categoryFilter?.addEventListener("change", () => {
    selectedCategory = categoryFilter.value;
    document.querySelectorAll(".category").forEach(item => item.classList.toggle("active", (item.dataset.category || "").toLowerCase() === selectedCategory));
    searchProducts();
});
locationSearch?.addEventListener("input", () => {
    selectedLocation = locationSearch.value.trim().toLowerCase();
    searchProducts();
});
sortProducts?.addEventListener("change", () => {
    selectedSort = sortProducts.value;
    searchProducts();
});
clearFiltersButton?.addEventListener("click", () => {
    selectedCategory = "";
    selectedLocation = "";
    if (categoryFilter) categoryFilter.value = "";
    selectedSort = "recommended";
    if (searchInput) searchInput.value = "";
    if (locationSearch) locationSearch.value = "";
    if (sortProducts) sortProducts.value = "recommended";
    document.querySelectorAll(".category").forEach(item => item.classList.remove("active"));
    searchProducts();
});

const originalSearchProducts = searchProducts;
searchProducts = function() {
    updateCategoryOptions();
    updateLocationOptions();
    return originalSearchProducts();
};

// Load the shop directory independently from the product catalogue.
// This guarantees the initial HTML loading placeholders are always replaced.
async function loadMarketplaceShopDirectory() {
    const directory = document.getElementById("marketplaceShopDirectory");
    const count = document.getElementById("shopDirectoryCount");
    if (!directory) return;

    try {
        let result = await db.from("sellers")
            .select("id, name, shop_name, shop_slug, location")
            .order("shop_name", { ascending: true });

        // Compatibility fallback for databases that do not yet have shop_name.
        if (result.error && /shop_name|column/i.test(result.error.message || "")) {
            result = await db.from("sellers")
                .select("id, name, shop_slug, location")
                .order("name", { ascending: true });
        }
        if (result.error) throw result.error;

        marketplaceShops = (result.data || []).map(seller => ({
            ...seller,
            shop_name: seller.shop_name || seller.name || "Local Shop"
        }));

        renderMarketplaceShops();
        if (count && !marketplaceShops.length) {
            count.textContent = "0 shops";
        }
    } catch (error) {
        console.warn("Independent shop directory load failed:", error);
        if (count) count.textContent = "Shops unavailable";
        directory.replaceChildren();
        const message = document.createElement("p");
        message.className = "shop-directory-empty";
        message.textContent = "We couldn't load local shops right now. Please try again later.";
        directory.appendChild(message);
    }
}

loadMarketplaceShopDirectory();
loadProducts();


/* Accessible dropdown navigation menu */
(() => {
    const toggle = document.getElementById("headerMenuToggle");
    const panel = document.getElementById("headerMenuPanel");
    if (!toggle || !panel) return;

    const closeMenu = () => {
        panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        toggle.classList.remove("is-open");
    };

    toggle.addEventListener("click", event => {
        event.stopPropagation();
        const opening = panel.hidden;
        panel.hidden = !opening;
        toggle.setAttribute("aria-expanded", String(opening));
        toggle.classList.toggle("is-open", opening);
    });

    panel.addEventListener("click", event => {
        if (event.target.closest("a")) closeMenu();
    });

    document.addEventListener("click", event => {
        if (!event.target.closest(".header-menu-wrap")) closeMenu();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeMenu();
            toggle.focus();
        }
    });
})();
