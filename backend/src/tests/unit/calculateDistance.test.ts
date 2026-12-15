import { expect } from "chai";
import { CalculateDistance } from "../../shared/utils/calculate-distance";
import { ApplicationError } from "../../shared/errors/applicationError";

describe("calculateDistance utility", () => {
    it("should return 0 when coordinates are identical", () => {
        const result = CalculateDistance(12.9716, 77.5946, 12.9716, 77.5946);
        expect(result).to.equal(0);
    });

    it("should calculate positive distance between two distinct coordinates", () => {
        const result = CalculateDistance(12.9716, 77.5946, 13.0827, 80.2707);
        expect(result).to.be.a("number");
        expect(result).to.be.greaterThan(280);
        expect(result).to.be.lessThan(300);
    });

    it("should construct ApplicationError with expected properties when thrown", () => {
        const throwFn = () => {
            throw new ApplicationError("INVALID_INPUT", "Invalid coordinates", "VALIDATION");
        };

        expect(throwFn).to.throw(ApplicationError, "Invalid coordinates");

        try {
            throwFn();
        } catch (err) {
            expect(err).to.be.instanceOf(ApplicationError);
            expect(err).to.have.property("code", "INVALID_INPUT");
            expect(err).to.have.property("kind", "VALIDATION");
        }
    });
});
