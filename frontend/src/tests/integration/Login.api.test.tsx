import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "../mocks/server";
import Login from "../../features/auth/pages/Login/Login";
import { useAuthStore } from "../../features/auth/stores/auth.store";

function renderLoginWithProviders() {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false }
        }
    });

    return render(
        <QueryClientProvider client={queryClient}>
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        </QueryClientProvider>
    );
}

describe("Login API integration", () => {
    beforeAll(() => {
        server.listen({ onUnhandledRequest: "error" });
    });

    afterEach(() => {
        server.resetHandlers();
        useAuthStore.getState().clearAuth();
    });

    afterAll(() => {
        server.close();
    });

    it("completes login flow without validation errors or error alert on 200", async () => {
        const user = userEvent.setup();
        renderLoginWithProviders();

        await user.type(screen.getByLabelText("Email"), "customer@example.com");
        await user.type(screen.getByLabelText("Password"), "secret123");
        await user.click(screen.getByRole("button", { name: "Login" }));

        await waitFor(() => {
            expect(useAuthStore.getState().isAuthenticated).toBe(true);
        });

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("displays error alert with server message when login returns 401", async () => {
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

        const user = userEvent.setup();
        renderLoginWithProviders();

        await user.type(screen.getByLabelText("Email"), "customer@example.com");
        await user.type(screen.getByLabelText("Password"), "wrongpass");
        await user.click(screen.getByRole("button", { name: "Login" }));

        const alert = await screen.findByRole("alert");
        expect(alert).toBeInTheDocument();
        expect(alert).toHaveTextContent("Invalid email or password");
    });
});
