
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
let showMarketplaceProductCount = false;

async function loadMarketplaceDisplaySettings() {
    if (!productCount) return;
    productCount.hidden = true;
    try {
        const { data, error } = await db
            .from("marketplace_display_settings")
            .select("show_product_count")
            .eq("setting_key", "marketplace")
            .maybeSingle();
        if (error) throw error;
        showMarketplaceProductCount = data?.show_product_count === true;
        productCount.hidden = !showMarketplaceProductCount;
        if (showMarketplaceProductCount) updateMarketplaceProductCount();
    } catch (error) {
        console.warn("Marketplace display settings unavailable:", error);
        showMarketplaceProductCount = false;
        productCount.hidden = true;
    }
}

function updateMarketplaceProductCount() {
    if (!productCount || !showMarketplaceProductCount) return;
    db.from("products").select("id", { count: "exact", head: true })
        .eq("available", true)
        .then(({ count, error }) => {
            if (error) throw error;
            productCount.textContent = Number(count || 0).toLocaleString() +
                (Number(count) === 1 ? " product listed" : " products listed");
            productCount.hidden = false;
        })
        .catch(error => console.warn("Could not load marketplace product count:", error));
}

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
            <div class="loading"><p>Loading products from mamaKlubo.com...</p></div>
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
            } else marketplaceShops = publicShops || [];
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
                "is_maklubo_verified_seller",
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
        verified.textContent = "✓ maKlubo Verified";
        verified.style.cssText = "position:absolute;top:10px;right:10px;background:#087e83;color:#fff;padding:6px 10px;border-radius:20px;font-size:12px;font-weight:800;z-index:2";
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
        sellerBadge.innerHTML = '<span aria-hidden="true">✓</span> Verified';
        sellerBadge.setAttribute("aria-label", "maKlubo Verified seller");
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
      ? '<span class="maklubo-detail-verified"><span aria-hidden="true">✓</span> maKlubo Verified Seller</span>'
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
        badge.innerHTML = '<span aria-hidden="true">✓</span> Verified';
        badge.setAttribute("aria-label", "maKlubo Verified seller");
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


// 9. DISPLAY PRODUCTS AND SHOP MATCHES

function displayProducts(items, shopMatches = []) {
    productGrid.innerHTML = "";

    const hasSearch = Boolean((searchInput?.value || "").trim());
    if (productCount && showMarketplaceProductCount) {
        updateMarketplaceProductCount();
    }

    if (shopMatches.length) {
        const shopHeading = document.createElement("div");
        shopHeading.className = "market-result-heading";
        shopHeading.textContent = "Shops and businesses";
        productGrid.appendChild(shopHeading);
        shopMatches.forEach(seller => productGrid.appendChild(createShopResultCard(seller)));
    }

    if (items.length) {
        if (shopMatches.length) {
            const productHeading = document.createElement("div");
            productHeading.className = "market-result-heading";
            productHeading.textContent = "Matching products";
            productGrid.appendChild(productHeading);
        }
        items.forEach(product => productGrid.appendChild(createProductCard(product)));
    }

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

    if (!items.length && !shopMatches.length) {
        const empty = document.createElement("div");
        empty.className = "empty-message";
        const heading = document.createElement("h3");
        heading.textContent = "No matches found";
        const message = document.createElement("p");
        message.textContent = "Try another product name, shop name, or business name.";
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

if (searchInput) {
    searchInput.addEventListener("input", searchProducts);
}

if (searchButton) {
    searchButton.addEventListener("click", searchProducts);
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

// 14. START MARKETPLACE

loadMarketplaceDisplaySettings();
loadProducts();
