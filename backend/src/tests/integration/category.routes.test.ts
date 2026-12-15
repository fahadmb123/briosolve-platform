import { expect } from "chai";
import sinon from "sinon";
import request from "supertest";
import { createApp } from "../../app/app";
import { buildCategoryRoute } from "../../modules/service-catalog/presentation/routes/category.routes";
import { CategoryController } from "../../modules/service-catalog/presentation/controller/category.controller";
import { errorHandler } from "../../shared/middlewares/error-handler";
import { JwtService } from "../../shared/services/jwt.service";
import { db } from "../../shared/database/client";

describe("Category routes integration tests", () => {
    afterEach(() => {
        sinon.restore();
    });

    function buildTestApp(overrides?: { getCategories?: sinon.SinonStub; addCategory?: sinon.SinonStub }) {
        const app = createApp();
        const controller = new CategoryController(
            { execute: overrides?.addCategory ?? sinon.stub() } as never,
            { uploadImage: sinon.stub(), deleteImage: sinon.stub() } as never,
            { execute: sinon.stub() } as never,
            { execute: overrides?.getCategories ?? sinon.stub().resolves({ categories: [], total: 0, totalPages: 0 }) } as never,
            { execute: sinon.stub() } as never
        );

        app.use("/api/categories", buildCategoryRoute({ category: controller }));
        app.use(errorHandler);
        return app;
    }

    it("GET /api/categories returns 200 and expected JSON shape", async () => {
        const getCategoriesStub = sinon.stub().resolves({
            categories: [{ id: "cat-1", name: "Cleaning" }],
            total: 1,
            totalPages: 1,
        });
        const app = buildTestApp({ getCategories: getCategoriesStub });

        const res = await request(app).get("/api/categories");

        expect(res.status).to.equal(200);
        expect(res.body).to.have.property("success", true);
        expect(res.body.data).to.have.property("categories").with.lengthOf(1);
        expect(res.body.data).to.have.property("total", 1);
    });

    it("POST /api/categories without auth cookie returns 401", async () => {
        const app = buildTestApp();

        const res = await request(app).post("/api/categories").send({ name: "Cleaning" });

        expect(res.status).to.equal(401);
        expect(res.body).to.have.property("success", false);
    });

    it("POST /api/categories with admin auth and invalid body returns 400", async () => {
        sinon.stub(JwtService.prototype, "verify").returns({
            userId: "admin-1",
            role: "ADMIN",
        } as never);
        const userQueryChain = {
            include: () => userQueryChain,
            first: sinon.stub().resolves({
                id: "admin-1",
                status: "ACTIVE",
                role: "ADMIN",
            }),
        };
        sinon.stub(db.orm.public.users, "where").returns(userQueryChain as never);

        const app = buildTestApp();

        const res = await request(app)
            .post("/api/categories")
            .set("Cookie", ["access_token=valid-admin-token"])
            .send({});

        expect(res.status).to.equal(400);
        expect(res.body).to.have.property("success", false);
    });

    it("GET /api/non-existent-route returns 404", async () => {
        const app = buildTestApp();

        const res = await request(app).get("/api/non-existent-route");

        expect(res.status).to.equal(404);
    });
});
