
// =====================================================
// KLUBO ONLINE - SELLER REGISTRATION
// =====================================================

// SUPABASE CONNECTION
const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";

const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// FORM ELEMENTS
const signupForm = document.getElementById("signupForm");
const signupButton = document.getElementById("signupButton");

// CREATE SHOP URL SLUG
function createSlug(value) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

// SELLER REGISTRATION
if (signupForm) {

    signupForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        // GET FORM VALUES
        const fullName = document.getElementById("fullName").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const shopName = document.getElementById("shopName").value.trim();
        const location = document.getElementById("location").value.trim();
        const shopSlug = createSlug(
            document.getElementById("shopSlug").value
        );
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        // VALIDATE FORM
        if (
            !fullName ||
            !phone ||
            !shopName ||
            !location ||
            !shopSlug ||
            !email ||
            !password
        ) {
            alert("Please complete all registration fields.");
            return;
        }

        if (password.length < 6) {
            alert("Your password must contain at least 6 characters.");
            return;
        }

        // PREVENT MULTIPLE SUBMISSIONS
        signupButton.disabled = true;
        signupButton.textContent = "Creating Account...";

        try {

            // CREATE SUPABASE AUTH ACCOUNT
            const { data, error } = await db.auth.signUp({
                email: email,
                password: password,

                options: {
                    data: {
                        name: fullName,
                        full_name: fullName,
                        phone: phone,
                        shop_name: shopName,
                        shop_slug: shopSlug,
                        location: location
                    }
                }
            });

            if (error) {
                throw error;
            }

            if (!data.user) {
                throw new Error(
                    "Account creation could not be completed."
                );
            }

            // SAVE SELLER PROFILE WHEN A SESSION EXISTS
            if (data.session) {

                const sellerProfile = {
                    id: data.user.id,
                    name: fullName,
                    phone: phone,
                    shop_name: shopName,
                    shop_slug: shopSlug,
                    location: location
                };

                const { error: profileError } = await db
                    .from("sellers")
                    .upsert(sellerProfile, {
                        onConflict: "id"
                    });

                if (profileError) {
                    console.error(
                        "Seller profile error:",
                        profileError
                    );

                    alert(
                        "Your account was created, but your shop profile " +
                        "could not be saved: " +
                        profileError.message
                    );

                    return;
                }

                alert(
                    "Congratulations! Your seller account has been created. " +
                    "You can now log in."
                );

                window.location.href = "login.html";

            } else {

                // EMAIL CONFIRMATION IS REQUIRED
                alert(
                    "Your account has been created. Please confirm your " +
                    "email address before logging in. Your shop profile " +
                    "will be created when you first log in."
                );

            }

        } catch (error) {

            console.error("Registration error:", error);

            alert(
                "Registration failed: " + error.message
            );

        } finally {

            signupButton.disabled = false;
            signupButton.textContent = "Create Seller Account";

        }

    });

}
