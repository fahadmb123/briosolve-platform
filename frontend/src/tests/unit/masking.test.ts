import { maskEmail, maskPhoneNumber } from "../../shared/utils/masking";

describe("masking utilities", () => {
    let sampleLongEmail: string;
    let samplePhoneWithSpaces: string;

    beforeEach(() => {
        sampleLongEmail = "johndoe@example.com";
        samplePhoneWithSpaces = "987-654 3210";
    });

    describe("maskEmail", () => {
        it("returns an empty string when input is empty", () => {
            const result = maskEmail("");

            expect(result).toBe("");
            expect(result).toBeFalsy();
        });

        it("returns invalid email unchanged when '@' is missing", () => {
            const result = maskEmail("invalidemail.com");

            expect(result).toBe("invalidemail.com");
            expect(result).toBeTruthy();
        });

        it("masks short usernames with a single asterisk", () => {
            const result = maskEmail("ab@example.com");

            expect(result).toBe("a*@example.com");
            expect(result).toContain("@example.com");
        });

        it("masks long usernames while keeping first two and last one character", () => {
            const result = maskEmail(sampleLongEmail);

            expect(result).toBe("jo****e@example.com");
            expect(result.length).toBe(sampleLongEmail.length);
        });

        it("throws when given a non-string input", () => {
            const callWithNonString = () => maskEmail(12345 as unknown as string);

            expect(callWithNonString).toThrow();
        });
    });

    describe("maskPhoneNumber", () => {
        it("returns an empty string when input is empty", () => {
            const result = maskPhoneNumber("");

            expect(result).toBe("");
            expect(result).toBeFalsy();
        });

        it("returns short phone numbers unchanged", () => {
            const result = maskPhoneNumber("12345");

            expect(result).toBe("12345");
            expect(result.length).toBe(5);
        });

        it("masks valid phone numbers keeping first 3 and last 4 digits", () => {
            const result = maskPhoneNumber("9876543210");

            expect(result).toBe("987***3210");
            expect(result.length).toBe(10);
        });

        it("removes spaces and hyphens before masking", () => {
            const result = maskPhoneNumber(samplePhoneWithSpaces);

            expect(result).toBe("987***3210");
            expect(result).not.toContain("-");
            expect(result).not.toContain(" ");
        });
    });
});
