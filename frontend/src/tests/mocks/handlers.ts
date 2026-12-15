import { http, HttpResponse } from "msw";

export const mockLoginUser = {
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

export const handlers = [
    http.post("*/api/auth/login", async ({ request }) => {
        const body = (await request.json()) as { email?: string; password?: string };

        if (body.email === "customer@example.com" && body.password === "secret123") {
            return HttpResponse.json(
                {
                    success: true,
                    message: "Login successful",
                    data: {
                        accessToken: "mock-access-token",
                        user: mockLoginUser
                    }
                },
                { status: 200 }
            );
        }

        return HttpResponse.json(
            {
                success: false,
                code: "INVALID_CREDENTIALS",
                message: "Invalid email or password"
            },
            { status: 401 }
        );
    }),

    http.get("*/api/subscription/me", () => {
        return HttpResponse.json(
            {
                success: true,
                data: null
            },
            { status: 200 }
        );
    })
];
