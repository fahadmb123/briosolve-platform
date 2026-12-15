import { http, HttpResponse } from "msw";
import { server } from "../mocks/server";
import { login } from "../../features/auth/services/auth.service";

describe("auth.service login API", () => {
    beforeAll(() => {
        server.listen({ onUnhandledRequest: "error" });
    });

    afterEach(() => {
        server.resetHandlers();
    });

    afterAll(() => {
        server.close();
    });

    it("resolves with user data when login succeeds", async () => {
        const response = await login({
            email: "customer@example.com",
            password: "secret123"
        });

        expect(response.success).toBe(true);
        expect(response.message).toBe("Login successful");
        expect(response.data.accessToken).toBe("mock-access-token");
        expect(response.data.user.email).toBe("customer@example.com");
    });

    it("rejects with normalized error when login returns 401", async () => {
        server.use(
            http.post("*/api/auth/login", () => {
                return HttpResponse.json(
                    {
                        success: false,
                        code: "INVALID_CREDENTIALS",
                        message: "Invalid email or password"
                    },
                    { status: 401 }
                );
            })
        );

        await expect(
            login({
                email: "wrong@example.com",
                password: "wrongpassword"
            })
        ).rejects.toMatchObject({
            message: "Invalid email or password",
            status: 401
        });
    });
});
