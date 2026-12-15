describe("Login E2E", () => {
    const mockUser = {
        id: "user-1",
        name: "Test Customer",
        email: "customer@example.com",
        role: "CUSTOMER",
        current_address_id: null,
        status: "ACTIVE",
        email_verified: true,
        phone_verified: true,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
        customer_profile: null,
        provider_profile: null
    };

    beforeEach(() => {
        cy.intercept("GET", "**/api/auth/me", {
            statusCode: 401,
            body: { success: false, message: "Unauthorized" }
        }).as("getMe");

        cy.intercept("GET", "**/api/subscription/me", {
            statusCode: 200,
            body: { success: true, data: null }
        }).as("getSubscription");
    });

    it("renders login UI and shows validation errors without calling login API on empty submit", () => {
        cy.intercept("POST", "**/api/auth/login").as("loginRequest");

        cy.visit("/login");

        cy.contains("h1", "Hi Customer").should("be.visible");
        cy.contains("Welcome to Briosolve").should("be.visible");
        cy.get("#email").should("be.visible");
        cy.get("#password").should("be.visible");
        cy.contains("button", "Login").should("be.visible");
        cy.contains("a", "Forgot password ?").should("have.attr", "href", "/forgot-password");
        cy.contains("a", "Register").should("have.attr", "href", "/register");
        cy.contains("a", "Join as a Provider").should("have.attr", "href", "/provider/register");

        cy.contains("button", "Login").click();

        cy.contains("Email is required").should("be.visible");
        cy.contains("Password is required").should("be.visible");
        cy.get("@loginRequest.all").should("have.length", 0);
    });

    it("logs in a CUSTOMER and redirects to / with mocked backend", () => {
        cy.intercept("POST", "**/api/auth/login", {
            statusCode: 200,
            body: {
                success: true,
                message: "Login successful",
                data: {
                    accessToken: "mock-access-token",
                    user: mockUser
                }
            }
        }).as("loginRequest");

        cy.intercept("GET", "**/api/auth/me", {
            statusCode: 200,
            body: {
                success: true,
                data: mockUser
            }
        }).as("getMeSuccess");

        cy.visit("/login");

        cy.get("#email").type("customer@example.com");
        cy.get("#password").type("secret123");
        cy.contains("button", "Login").click();

        cy.wait("@loginRequest").its("request.body").should("deep.equal", {
            email: "customer@example.com",
            password: "secret123"
        });

        cy.location("pathname").should("eq", "/");
        cy.get('[role="alert"]').should("not.exist");
    });

    it("shows error alert on 401 login failure and dismisses it on close click", () => {
        cy.intercept("POST", "**/api/auth/login", {
            statusCode: 401,
            body: {
                success: false,
                code: "INVALID_CREDENTIALS",
                message: "Invalid email or password"
            }
        }).as("loginError");

        cy.visit("/login");

        cy.get("#email").type("customer@example.com");
        cy.get("#password").type("wrongpass");
        cy.contains("button", "Login").click();

        cy.wait("@loginError");
        cy.get('[role="alert"]').should("be.visible").and("contain.text", "Invalid email or password");

        cy.get('button[aria-label="Dismiss error"]').click();
        cy.get('[role="alert"]').should("not.exist");
    });
});
