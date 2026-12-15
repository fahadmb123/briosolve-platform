describe("Support Tickets CRUD E2E", () => {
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

    it("creates a support ticket and displays it in the mocked ticket list", () => {
        const tickets: Array<Record<string, unknown>> = [];

        cy.intercept("GET", "**/api/auth/me", {
            statusCode: 200,
            body: { success: true, data: mockUser }
        }).as("getMe");

        cy.intercept("GET", "**/api/subscription/me", {
            statusCode: 200,
            body: { success: true, data: null }
        }).as("getSubscription");

        cy.intercept("GET", "**/api/booking/customer*", {
            statusCode: 200,
            body: {
                success: true,
                data: {
                    bookings: [
                        {
                            id: "booking-1",
                            bookingNumber: "BK-1001",
                            serviceRequestTitle: "AC Repair",
                            providerName: "John Doe",
                            status: "COMPLETED",
                            scheduledDate: "2026-01-01T00:00:00.000Z"
                        }
                    ],
                    total: 1,
                    totalPages: 1
                }
            }
        }).as("getBookings");

        cy.intercept("GET", "**/api/notifications/**", {
            statusCode: 200,
            body: { success: true, data: { notifications: [], unreadCount: 0 } }
        }).as("getNotifications");

        cy.intercept("GET", "**/api/support/tickets/my*", (req) => {
            req.reply({
                statusCode: 200,
                body: {
                    success: true,
                    data: {
                        tickets,
                        total: tickets.length,
                        counts: {
                            all: tickets.length,
                            active: tickets.length,
                            resolved: 0
                        }
                    }
                }
            });
        }).as("getMyTickets");

        cy.intercept("POST", "**/api/support/tickets", (req) => {
            const created = {
                id: "ticket-1",
                ticketNumber: "TK-1001",
                bookingNumber: req.body.bookingNumber || "BK-1001",
                category: req.body.category || "PAYMENT_REFUND",
                categoryLabel: req.body.categoryLabel || "Booking Dispute",
                subject: req.body.subject || "Technician did not show up on time (BK-1001)",
                description: req.body.description,
                status: "OPEN",
                createdAt: "2026-01-01T00:00:00.000Z"
            };
            tickets.push(created);
            req.reply({
                statusCode: 201,
                body: {
                    success: true,
                    message: "Support ticket submitted",
                    data: created
                }
            });
        }).as("createTicket");

        cy.visit("/support");
        cy.wait("@getMe");
        cy.wait("@getMyTickets");

        cy.contains("button", "Raise Concern").click();
        cy.get(".clean-item-row").first().should("contain.text", "AC Repair").click();
        cy.contains("button", "Technician did not show up on time").click();
        cy.get('textarea[name="description"]').should("be.visible").type("Need help with my account settings");
        cy.get('button[type="submit"]').click();

        cy.wait("@createTicket");
        cy.wait("@getMyTickets");

        cy.get(".clean-modal-close").click();
        cy.get(".clean-table-body").should("contain.text", "Need help with my account settings");
        cy.get(".clean-table-body").should("contain.text", "#TK-1001");
    });
});
