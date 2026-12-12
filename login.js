
const SUPABASE_URL = "https://jvvikokdhjzhqvjvppig.supabase.co";
const SUPABASE_KEY = "sb_publishable_1cQH2bCWY3dS-fIksacosA_sm-U-v3e";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
        auth: {
            detectSessionInUrl: false,
            persistSession: true,
            autoRefreshToken: true
        }
    }
);

// PAGE ELEMENTS
const loginSection = document.getElementById("loginSection");
const forgotSection = document.getElementById("forgotSection");
const resetSection = document.getElementById("resetSection");

const loginForm = document.getElementById("loginForm");
const forgotForm = document.getElementById("forgotPasswordForm");
const newPasswordForm = document.getElementById("newPasswordForm");

const loginButton = document.getElementById("loginButton");
const sendResetButton = document.getElementById("sendResetButton");
const updatePasswordButton = document.getElementById("updatePasswordButton");

const messageBox = document.getElementById("authMessage");

// MESSAGE DISPLAY
function showMessage(message, type = "success") {
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.style.display = "block";

    if (type === "error") {
        messageBox.style.background = "#fff0f0";
        messageBox.style.color = "#b42318";
        messageBox.style.border = "1px solid #f5c2c7";
    } else {
        messageBox.style.background = "#e8f7ee";
        messageBox.style.color = "#176b39";
        messageBox.style.border = "1px solid #b7e4c7";
    }
}

function clearMessage() {
    if (!messageBox) return;

    messageBox.textContent = "";
    messageBox.style.display = "none";
}

function showSection(section) {
    if (!loginSection || !forgotSection || !resetSection || !section) return;

    loginSection.hidden = true;
    forgotSection.hidden = true;
    resetSection.hidden = true;

    section.hidden = false;
    clearMessage();
}

function showLogin() {
    showSection(loginSection);
}

function setButtonLoading(button, loading, normalText) {
    if (!button) return;

    button.disabled = loading;
    button.textContent = loading ? "Please wait..." : normalText;
}

// REMOVE AUTH CALLBACK DATA FROM ADDRESS BAR
function cleanAuthUrl() {
    window.history.replaceState(
        {},
        document.title,
        window.location.pathname
    );
}

// SELLER PROFILE CHECK
async function checkSellerProfile(user) {
    if (!user || !user.id) {
        throw new Error("Unable to identify your account. Please log in again.");
    }

    const { data: seller, error } = await db
        .from("sellers")
        .select("id, shop_slug")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Seller profile lookup error:", error);
        throw new Error(
            "We could not verify your seller profile. Please try again."
        );
    }

    return seller;
}

// NAVIGATION
document.getElementById("forgotPasswordLink")?.addEventListener("click", function(event) {
    event.preventDefault();

    const loginEmail = document.getElementById("email")?.value.trim() || "";
    const recoveryEmail = document.getElementById("recoveryEmail");

    if (recoveryEmail) recoveryEmail.value = loginEmail;

    showSection(forgotSection);
});

document.getElementById("backToLogin")?.addEventListener("click", function(event) {
    event.preventDefault();
    showLogin();
});

document.getElementById("resetBackToLogin")?.addEventListener("click", function(event) {
    event.preventDefault();
    showLogin();
});

// SELLER LOGIN
if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        clearMessage();

        const email = document.getElementById("email")?.value.trim();
        const password = document.getElementById("password")?.value;

        if (!email || !password) {
            showMessage("Please enter your email and password.", "error");
            return;
        }

        setButtonLoading(loginButton, true, "Log In");

        try {
            const { data, error } = await db.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            if (!data.session || !data.user) {
                throw new Error("Login failed. Please try again.");
            }

            // Verify seller profile before entering dashboard
            const seller = await checkSellerProfile(data.user);

            if (seller) {
                window.location.href = "dashboard.html";
                return;
            }

            // Auth account exists, but seller profile is missing.
            // Send user to signup recovery flow.
            showMessage(
                "Your account is authenticated, but your seller profile is incomplete. Redirecting you to finish registration."
            );

            window.location.href = "signup.html";

        } catch (err) {
            console.error("Login error:", err);

            showMessage(
                err.message || "Something went wrong. Please check your internet connection.",
                "error"
            );

        } finally {
            setButtonLoading(loginButton, false, "Log In");
        }
    });
}

// REQUEST PASSWORD RESET
if (forgotForm) {
    forgotForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        clearMessage();

        const recoveryEmail = document.getElementById("recoveryEmail");
        const email = recoveryEmail?.value.trim();

        if (!email) {
            showMessage("Please enter your email address.", "error");
            return;
        }

        setButtonLoading(sendResetButton, true, "Send Reset Link");

        try {
            const redirectURL =
                window.location.origin + window.location.pathname;

            const { error } = await db.auth.resetPasswordForEmail(email, {
                redirectTo: redirectURL
            });

            if (error) throw error;

            showMessage(
                "If an account exists with this email, a password reset link has been sent. Please check your inbox and spam folder.",
                "success"
            );

        } catch (err) {
            console.error("Password reset request error:", err);

            showMessage(
                err.message || "Unable to send the reset email. Please try again.",
                "error"
            );

        } finally {
            setButtonLoading(sendResetButton, false, "Send Reset Link");
        }
    });
}

// HANDLE PASSWORD RECOVERY CALLBACKS
async function checkPasswordRecovery() {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));

    const code = urlParams.get("code");
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    const hashType = hashParams.get("type");

    try {
        // PKCE recovery callback
        if (code) {
            const { error } = await db.auth.exchangeCodeForSession(code);

            if (error) throw error;

            cleanAuthUrl();
            showSection(resetSection);
            showMessage("Your recovery link is verified. Enter your new password.");
            return;
        }

        // Token-based recovery callback
        if (
            accessToken &&
            refreshToken &&
            hashType === "recovery"
        ) {
            const { error } = await db.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken
            });

            if (error) throw error;

            cleanAuthUrl();
            showSection(resetSection);
            showMessage("Your recovery link is verified. Enter your new password.");
            return;
        }

        showLogin();

    } catch (err) {
        console.error("Recovery link error:", err);

        showLogin();

        showMessage(
            "This password reset link is invalid or expired. Please request another reset link.",
            "error"
        );
    }
}

// SAVE NEW PASSWORD
if (newPasswordForm) {
    newPasswordForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        clearMessage();

        const password = document.getElementById("newPassword")?.value || "";
        const confirmPassword =
            document.getElementById("confirmNewPassword")?.value || "";

        if (password.length < 8) {
            showMessage("Your password must contain at least 8 characters.", "error");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Your passwords do not match.", "error");
            return;
        }

        setButtonLoading(updatePasswordButton, true, "Update Password");

        try {
            const { data: sessionData, error: sessionError } =
                await db.auth.getSession();

            if (sessionError) throw sessionError;

            if (!sessionData.session) {
                throw new Error(
                    "Your recovery session has expired. Please request another reset link."
                );
            }

            const userEmail = sessionData.session.user.email || "";

            const { error } = await db.auth.updateUser({
                password
            });

            if (error) throw error;

            await db.auth.signOut();

            newPasswordForm.reset();
            showLogin();

            const emailInput = document.getElementById("email");
            if (emailInput) emailInput.value = userEmail;

            showMessage(
                "Your password has been changed successfully! You can now log in with your new password.",
                "success"
            );

        } catch (err) {
            console.error("Password update error:", err);

            showMessage(
                err.message || "Unable to update your password. Please try again.",
                "error"
            );

        } finally {
            setButtonLoading(updatePasswordButton, false, "Update Password");
        }
    });
}

// INITIALIZE LOGIN PAGE
checkPasswordRecovery();
