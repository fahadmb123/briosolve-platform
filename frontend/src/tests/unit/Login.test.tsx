import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import Login from "../../features/auth/pages/Login/Login";
import { useLogin } from "../../features/auth/hooks/use-otp-varify";

jest.mock("../../features/auth/hooks/use-otp-varify", () => ({
    useLogin: jest.fn()
}));

const mockedUseLogin = useLogin as jest.Mock;

describe("Login", () => {
    let mutateMock: jest.Mock;
    let resetMock: jest.Mock;

    beforeEach(() => {
        mutateMock = jest.fn();
        resetMock = jest.fn();
        mockedUseLogin.mockReturnValue({
            mutate: mutateMock,
            isPending: false,
            error: null,
            reset: resetMock
        });
    });

    it("renders initial UI elements and links", () => {
        render(
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        );

        expect(screen.getByRole("heading", { name: "Hi Customer" })).toBeInTheDocument();
        expect(screen.getByText("Welcome to Briosolve")).toBeInTheDocument();
        expect(screen.getByLabelText("Email")).toBeInTheDocument();
        expect(screen.getByLabelText("Password")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Forgot password ?" })).toHaveAttribute("href", "/forgot-password");
        expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute("href", "/register");
        expect(screen.getByRole("link", { name: "Join as a Provider" })).toHaveAttribute("href", "/provider/register");
    });

    it("shows no error alert initially when error is null", () => {
        render(
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        );

        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("shows validation errors and does not call mutate when submitting empty form", async () => {
        const user = userEvent.setup();
        render(
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        );

        await user.click(screen.getByRole("button", { name: "Login" }));

        expect(await screen.findByText("Email is required")).toBeInTheDocument();
        expect(await screen.findByText("Password is required")).toBeInTheDocument();
        expect(mutateMock).not.toHaveBeenCalled();
    });

    it("calls mutate with entered email and password on valid submit", async () => {
        const user = userEvent.setup();
        render(
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        );

        await user.type(screen.getByLabelText("Email"), "customer@example.com");
        await user.type(screen.getByLabelText("Password"), "secret123");
        await user.click(screen.getByRole("button", { name: "Login" }));

        expect(mutateMock).toHaveBeenCalledTimes(1);
        expect(mutateMock).toHaveBeenCalledWith({
            email: "customer@example.com",
            password: "secret123"
        });
    });

    it("disables submit button and shows Logging in... when isPending is true", () => {
        mockedUseLogin.mockReturnValue({
            mutate: mutateMock,
            isPending: true,
            error: null,
            reset: resetMock
        });

        render(
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        );

        const submitButton = screen.getByRole("button", { name: /Logging in.../i });
        expect(submitButton).toBeDisabled();
    });

    it("renders error alert and calls reset when dismiss button is clicked", async () => {
        const user = userEvent.setup();
        mockedUseLogin.mockReturnValue({
            mutate: mutateMock,
            isPending: false,
            error: { message: "Invalid credentials" },
            reset: resetMock
        });

        render(
            <MemoryRouter>
                <Login />
            </MemoryRouter>
        );

        const alert = screen.getByRole("alert");
        expect(alert).toBeInTheDocument();
        expect(alert).toHaveTextContent("Invalid credentials");

        await user.click(screen.getByRole("button", { name: "Dismiss error" }));
        expect(resetMock).toHaveBeenCalledTimes(1);
    });
});
